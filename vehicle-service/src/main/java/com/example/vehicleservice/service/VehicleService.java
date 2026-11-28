package com.example.vehicleservice.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.vehicleservice.dto.VehicleRequest;
import com.example.vehicleservice.entity.Vehicle;
import com.example.vehicleservice.repository.VehicleRepository;

@Service
public class VehicleService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("AVAILABLE", "BOOKED", "MAINTENANCE");

    private final VehicleRepository vehicleRepository;

    public VehicleService(VehicleRepository vehicleRepository) {
        this.vehicleRepository = vehicleRepository;
    }

    public List<Vehicle> getAllVehicles() {
        return vehicleRepository.findAll();
    }

    public List<Vehicle> getAvailableVehicles() {
        return vehicleRepository.findByStatusIgnoreCase("AVAILABLE");
    }

    public Vehicle getVehicleById(Long id) {
        return vehicleRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vehicle not found with id: " + id));
    }

    public Vehicle getVehicleByNumber(String vehicleNumber) {
        Vehicle vehicle = vehicleRepository.findByVehicleNumber(normalizeNumber(vehicleNumber));
        if (vehicle == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Vehicle not found: " + vehicleNumber);
        }
        return vehicle;
    }

    @Transactional
    public Vehicle addVehicle(VehicleRequest request) {
        validateVehicleFields(request.getVehicleNumber(), request.getType(), request.getSeatingCapacity(), request.getDailyRate());
        String normalizedNumber = normalizeNumber(request.getVehicleNumber());

        if (vehicleRepository.findByVehicleNumber(normalizedNumber) != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Vehicle number already exists: " + normalizedNumber);
        }

        Vehicle vehicle = new Vehicle();
        applyRequestFields(vehicle, request, normalizedNumber);
        vehicle.setStatus(resolveValidStatus(request.getStatus(), "AVAILABLE"));
        return vehicleRepository.save(vehicle);
    }

    @Transactional
    public Vehicle updateVehicle(Long id, VehicleRequest request) {
        Vehicle vehicle = getVehicleById(id);
        String targetNumber = isBlank(request.getVehicleNumber()) ? vehicle.getVehicleNumber() : normalizeNumber(request.getVehicleNumber());
        String targetType = isBlank(request.getType()) ? vehicle.getType() : request.getType().trim();

        validateVehicleFields(targetNumber, targetType, request.getSeatingCapacity(), request.getDailyRate());

        Vehicle existingByNumber = vehicleRepository.findByVehicleNumber(targetNumber);
        if (existingByNumber != null && !existingByNumber.getId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Vehicle number already exists: " + targetNumber);
        }

        vehicle.setVehicleNumber(targetNumber);
        vehicle.setType(targetType);
        if (request.getManufacturer() != null) vehicle.setManufacturer(trimToNull(request.getManufacturer()));
        if (request.getModel() != null) vehicle.setModel(trimToNull(request.getModel()));
        if (request.getFuelType() != null) vehicle.setFuelType(trimToNull(request.getFuelType()));
        if (request.getSeatingCapacity() != null) vehicle.setSeatingCapacity(request.getSeatingCapacity());
        if (request.getDailyRate() != null) vehicle.setDailyRate(request.getDailyRate());
        if (!isBlank(request.getStatus())) {
            vehicle.setStatus(resolveValidStatus(request.getStatus(), vehicle.getStatus()));
        }

        return vehicleRepository.save(vehicle);
    }

    @Transactional
    public Vehicle updateVehicleStatus(String vehicleNumber, String status) {
        Vehicle vehicle = getVehicleByNumber(vehicleNumber);
        vehicle.setStatus(resolveValidStatus(status, null));
        return vehicleRepository.save(vehicle);
    }

    @Transactional
    public void deleteVehicle(Long id) {
        Vehicle vehicle = getVehicleById(id);
        if ("BOOKED".equalsIgnoreCase(vehicle.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot delete a currently booked vehicle");
        }
        vehicleRepository.delete(vehicle);
    }

    private void applyRequestFields(Vehicle vehicle, VehicleRequest request, String normalizedNumber) {
        vehicle.setVehicleNumber(normalizedNumber);
        vehicle.setType(request.getType().trim());
        vehicle.setManufacturer(trimToNull(request.getManufacturer()));
        vehicle.setModel(trimToNull(request.getModel()));
        vehicle.setFuelType(trimToNull(request.getFuelType()));
        vehicle.setSeatingCapacity(request.getSeatingCapacity());
        vehicle.setDailyRate(request.getDailyRate());
    }

    private void validateVehicleFields(String vehicleNumber, String type, Integer seatingCapacity, BigDecimal dailyRate) {
        if (isBlank(vehicleNumber) || vehicleNumber.trim().length() > 20) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid vehicle number (max 20 chars) is required");
        }
        if (isBlank(type) || type.trim().length() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vehicle type (max 50 chars) is required");
        }
        if (seatingCapacity != null && (seatingCapacity < 1 || seatingCapacity > 100)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seating capacity must be between 1 and 100");
        }
        if (dailyRate != null && dailyRate.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Daily rate cannot be negative");
        }
    }

    private String resolveValidStatus(String status, String defaultStatus) {
        if (isBlank(status)) {
            if (defaultStatus != null) return defaultStatus;
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vehicle status is required");
        }
        String normalized = status.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid vehicle status. Allowed: AVAILABLE, BOOKED, MAINTENANCE");
        }
        return normalized;
    }

    private String normalizeNumber(String value) {
        return value == null ? "" : value.trim().toUpperCase();
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}

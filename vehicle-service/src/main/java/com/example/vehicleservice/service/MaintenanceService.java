package com.example.vehicleservice.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.vehicleservice.dto.MaintenanceRequest;
import com.example.vehicleservice.entity.MaintenanceRecord;
import com.example.vehicleservice.entity.Vehicle;
import com.example.vehicleservice.repository.MaintenanceRepository;
import com.example.vehicleservice.repository.VehicleRepository;

/**
 * Manages maintenance schedules and keeps vehicle availability synchronized.
 */
@Service
public class MaintenanceService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED");

    private final MaintenanceRepository maintenanceRepository;
    private final VehicleRepository vehicleRepository;

    public MaintenanceService(MaintenanceRepository maintenanceRepository, VehicleRepository vehicleRepository) {
        this.maintenanceRepository = maintenanceRepository;
        this.vehicleRepository = vehicleRepository;
    }

    public List<MaintenanceRecord> getAllRecords() {
        return maintenanceRepository.findAllByOrderByScheduledDateDescIdDesc();
    }

    public MaintenanceRecord getRecordById(Long id) {
        return maintenanceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance record not found: " + id));
    }

    public List<MaintenanceRecord> getByVehicleNumber(String vehicleNumber) {
        return maintenanceRepository.findByVehicleNumberOrderByScheduledDateDescIdDesc(vehicleNumber.trim().toUpperCase());
    }

    @Transactional
    public MaintenanceRecord createRecord(MaintenanceRequest request) {
        if (request == null || isBlank(request.getVehicleNumber()) || isBlank(request.getServiceType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vehicle number and service type are required");
        }
        if (request.getCost() != null && request.getCost().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maintenance cost cannot be negative");
        }

        String vehicleNumber = request.getVehicleNumber().trim().toUpperCase();
        Vehicle vehicle = vehicleRepository.findByVehicleNumber(vehicleNumber);
        if (vehicle == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Vehicle not found: " + vehicleNumber);
        }

        String status = isBlank(request.getStatus()) ? "IN_PROGRESS" : request.getStatus().trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid maintenance status");
        }
        if ("IN_PROGRESS".equals(status) && "BOOKED".equalsIgnoreCase(vehicle.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot start maintenance on a booked vehicle");
        }

        MaintenanceRecord record = new MaintenanceRecord();
        record.setVehicleNumber(vehicleNumber);
        record.setServiceType(request.getServiceType().trim());
        record.setDescription(trimToNull(request.getDescription()));
        record.setServiceCenter(trimToNull(request.getServiceCenter()));
        record.setCost(request.getCost());
        record.setScheduledDate(request.getScheduledDate() != null ? request.getScheduledDate() : LocalDate.now());
        record.setStatus(status);
        if ("COMPLETED".equals(status)) {
            record.setCompletedDate(request.getCompletedDate() != null ? request.getCompletedDate() : LocalDate.now());
        }

        syncVehicleStatus(vehicle, status);
        return maintenanceRepository.save(record);
    }

    @Transactional
    public MaintenanceRecord updateStatus(Long id, String status) {
        MaintenanceRecord record = getRecordById(id);
        if (isBlank(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status is required");
        }
        String normalized = status.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid maintenance status");
        }

        Vehicle vehicle = vehicleRepository.findByVehicleNumber(record.getVehicleNumber());
        if (vehicle != null) {
            if ("IN_PROGRESS".equals(normalized) && "BOOKED".equalsIgnoreCase(vehicle.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot move a booked vehicle into maintenance");
            }
            syncVehicleStatus(vehicle, normalized);
        }

        record.setStatus(normalized);
        if ("COMPLETED".equals(normalized) && record.getCompletedDate() == null) {
            record.setCompletedDate(LocalDate.now());
        }
        return maintenanceRepository.save(record);
    }

    @Transactional
    public void deleteRecord(Long id) {
        MaintenanceRecord record = getRecordById(id);
        if ("IN_PROGRESS".equalsIgnoreCase(record.getStatus())) {
            Vehicle vehicle = vehicleRepository.findByVehicleNumber(record.getVehicleNumber());
            if (vehicle != null && "MAINTENANCE".equalsIgnoreCase(vehicle.getStatus())) {
                vehicle.setStatus("AVAILABLE");
                vehicleRepository.save(vehicle);
            }
        }
        maintenanceRepository.delete(record);
    }

    private void syncVehicleStatus(Vehicle vehicle, String maintenanceStatus) {
        if ("IN_PROGRESS".equals(maintenanceStatus)) {
            vehicle.setStatus("MAINTENANCE");
            vehicleRepository.save(vehicle);
        } else if (("COMPLETED".equals(maintenanceStatus) || "CANCELLED".equals(maintenanceStatus))
                && "MAINTENANCE".equalsIgnoreCase(vehicle.getStatus())) {
            vehicle.setStatus("AVAILABLE");
            vehicleRepository.save(vehicle);
        }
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

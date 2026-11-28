package com.example.bookingservice.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.bookingservice.dto.BookingRequest;
import com.example.bookingservice.entity.Booking;
import com.example.bookingservice.entity.Customer;
import com.example.bookingservice.feign.VehicleClient;
import com.example.bookingservice.repository.BookingRepository;
import com.example.bookingservice.repository.CustomerRepository;

@Service
public class BookingService {

    private static final Set<String> ACTIVE_STATUSES = Set.of("CONFIRMED", "ACTIVE");
    private static final Pattern INDIAN_PHONE_PATTERN = Pattern.compile("^(\\+91[-\\s]?)?[6-9]\\d{9}$");

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private VehicleClient vehicleClient;

    public List<Booking> getAllBookings() {
        return bookingRepository.findAllByOrderByIdDesc();
    }

    public Booking getBookingById(Long bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found with id: " + bookingId));
    }

    @Transactional
    public Booking createBooking(BookingRequest request) {
        if (request == null || isBlank(request.getCustomerName()) || isBlank(request.getPickupLocation())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer name and pickup location are required");
        }
        if (!isBlank(request.getCustomerPhone()) && !INDIAN_PHONE_PATTERN.matcher(request.getCustomerPhone().trim()).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Indian phone number format");
        }

        LocalDate startDate = request.getStartDate() != null ? request.getStartDate() : LocalDate.now();
        LocalDate endDate = request.getEndDate() != null ? request.getEndDate() : startDate;
        if (endDate.isBefore(startDate)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End date cannot be before start date");
        }

        Map<String, Object> selectedVehicle = resolveVehicle(request.getVehicleNumber());
        String vehicleNumber = String.valueOf(selectedVehicle.get("vehicleNumber"));
        String vehicleStatus = String.valueOf(selectedVehicle.get("status"));

        if (!"AVAILABLE".equalsIgnoreCase(vehicleStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Vehicle is not available for booking: " + vehicleNumber);
        }

        validateNoOverlappingBookings(vehicleNumber, startDate, endDate);

        Customer customer = resolveOrCreateCustomer(request);

        Booking booking = new Booking();
        booking.setCustomerId(customer.getId());
        booking.setCustomerName(customer.getName());
        booking.setCustomerPhone(trimToNull(request.getCustomerPhone()));
        booking.setCustomerEmail(trimToNull(request.getCustomerEmail()));
        booking.setPickupLocation(request.getPickupLocation().trim());
        booking.setVehicleNumber(vehicleNumber);
        booking.setStartDate(startDate);
        booking.setEndDate(endDate);
        booking.setTotalAmount(calculateTotalAmount(selectedVehicle, startDate, endDate));
        booking.setStatus("CONFIRMED");

        Booking saved = bookingRepository.save(booking);
        vehicleClient.updateVehicleStatus(vehicleNumber, "BOOKED");
        return saved;
    }

    @Transactional
    public Booking startRental(Long bookingId) {
        Booking booking = getBookingById(bookingId);
        if (!"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only CONFIRMED bookings can be started");
        }
        booking.setStatus("ACTIVE");
        return bookingRepository.save(booking);
    }

    @Transactional
    public Booking completeRental(Long bookingId) {
        Booking booking = getBookingById(bookingId);
        if (!"CONFIRMED".equalsIgnoreCase(booking.getStatus()) && !"ACTIVE".equalsIgnoreCase(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only CONFIRMED or ACTIVE bookings can be completed");
        }
        booking.setStatus("COMPLETED");
        Booking saved = bookingRepository.save(booking);
        releaseVehicle(booking.getVehicleNumber());
        return saved;
    }

    @Transactional
    public String cancelBooking(Long bookingId) {
        Booking booking = getBookingById(bookingId);

        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            return "Booking is already cancelled";
        }
        if ("COMPLETED".equalsIgnoreCase(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Completed rentals cannot be cancelled");
        }

        booking.setStatus("CANCELLED");
        bookingRepository.save(booking);
        releaseVehicle(booking.getVehicleNumber());

        return "Booking cancelled successfully";
    }

    private Map<String, Object> resolveVehicle(String requestedNumber) {
        if (!isBlank(requestedNumber)) {
            return vehicleClient.getVehicleByNumber(requestedNumber.trim().toUpperCase());
        }
        List<Map<String, Object>> available = vehicleClient.getAvailableVehicles();
        if (available == null || available.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No available vehicles found");
        }
        return available.get(0);
    }

    private void validateNoOverlappingBookings(String vehicleNumber, LocalDate startDate, LocalDate endDate) {
        List<Booking> activeBookings = bookingRepository.findByVehicleNumberAndStatusIn(vehicleNumber, ACTIVE_STATUSES);
        for (Booking existing : activeBookings) {
            LocalDate existingStart = existing.getStartDate();
            LocalDate existingEnd = existing.getEndDate();
            if (existingStart == null || existingEnd == null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Vehicle already has an active booking: " + vehicleNumber);
            }
            boolean overlaps = !startDate.isAfter(existingEnd) && !endDate.isBefore(existingStart);
            if (overlaps) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Vehicle " + vehicleNumber + " is already booked for overlapping dates");
            }
        }
    }

    private Customer resolveOrCreateCustomer(BookingRequest request) {
        if (request.getCustomerId() != null) {
            return customerRepository.findById(request.getCustomerId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found: " + request.getCustomerId()));
        }
        String name = request.getCustomerName().trim();
        return customerRepository.findFirstByNameIgnoreCase(name)
                .map(existing -> {
                    if (!isBlank(request.getCustomerPhone())) existing.setPhone(request.getCustomerPhone().trim());
                    if (!isBlank(request.getCustomerEmail())) existing.setEmail(request.getCustomerEmail().trim());
                    return customerRepository.save(existing);
                })
                .orElseGet(() -> {
                    Customer created = new Customer();
                    created.setName(name);
                    created.setPhone(trimToNull(request.getCustomerPhone()));
                    created.setEmail(trimToNull(request.getCustomerEmail()));
                    created.setCity(trimToNull(request.getPickupLocation()));
                    return customerRepository.save(created);
                });
    }

    private BigDecimal calculateTotalAmount(Map<String, Object> vehicle, LocalDate startDate, LocalDate endDate) {
        Object rateObj = vehicle.get("dailyRate");
        if (rateObj == null) {
            return null;
        }
        BigDecimal dailyRate = new BigDecimal(String.valueOf(rateObj));
        long days = ChronoUnit.DAYS.between(startDate, endDate) + 1;
        return dailyRate.multiply(BigDecimal.valueOf(Math.max(1L, days)));
    }

    private void releaseVehicle(String vehicleNumber) {
        if (isBlank(vehicleNumber)) return;
        if (bookingRepository.findByVehicleNumberAndStatusIn(vehicleNumber, ACTIVE_STATUSES).isEmpty()) {
            vehicleClient.updateVehicleStatus(vehicleNumber, "AVAILABLE");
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

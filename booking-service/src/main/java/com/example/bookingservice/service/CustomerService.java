package com.example.bookingservice.service;

import java.util.List;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.bookingservice.entity.Booking;
import com.example.bookingservice.entity.Customer;
import com.example.bookingservice.repository.BookingRepository;
import com.example.bookingservice.repository.CustomerRepository;

/**
 * Business service for managing DriveEase customers and their booking histories.
 */
@Service
public class CustomerService {

    private static final Pattern INDIAN_PHONE_PATTERN = Pattern.compile("^(\\+91[-\\s]?)?[6-9]\\d{9}$");

    private final CustomerRepository customerRepository;
    private final BookingRepository bookingRepository;

    public CustomerService(CustomerRepository customerRepository, BookingRepository bookingRepository) {
        this.customerRepository = customerRepository;
        this.bookingRepository = bookingRepository;
    }

    public List<Customer> getAllCustomers() {
        return customerRepository.findAllByOrderByIdDesc();
    }

    public Customer getCustomerById(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found with id: " + id));
    }

    public List<Booking> getCustomerBookings(Long id) {
        Customer customer = getCustomerById(id);
        List<Booking> byId = bookingRepository.findByCustomerIdOrderByIdDesc(id);
        if (!byId.isEmpty()) {
            return byId;
        }
        return bookingRepository.findByCustomerNameIgnoreCaseOrderByIdDesc(customer.getName());
    }

    @Transactional
    public Customer createCustomer(Customer request) {
        validateCustomer(request);
        Customer customer = new Customer();
        applyFields(customer, request);
        return customerRepository.save(customer);
    }

    @Transactional
    public Customer updateCustomer(Long id, Customer request) {
        Customer existing = getCustomerById(id);
        validateCustomer(request);
        applyFields(existing, request);
        return customerRepository.save(existing);
    }

    @Transactional
    public void deleteCustomer(Long id) {
        Customer existing = getCustomerById(id);
        List<Booking> bookings = getCustomerBookings(id);
        boolean hasOpen = bookings.stream()
                .anyMatch(b -> "CONFIRMED".equalsIgnoreCase(b.getStatus()) || "ACTIVE".equalsIgnoreCase(b.getStatus()));
        if (hasOpen) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot delete customer with active or confirmed bookings");
        }
        customerRepository.delete(existing);
    }

    private void validateCustomer(Customer request) {
        if (request == null || request.getName() == null || request.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer name is required");
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()
                && !INDIAN_PHONE_PATTERN.matcher(request.getPhone().trim()).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Indian phone number format");
        }
    }

    private void applyFields(Customer target, Customer source) {
        target.setName(source.getName().trim());
        target.setPhone(trimToNull(source.getPhone()));
        target.setEmail(trimToNull(source.getEmail()));
        target.setCity(trimToNull(source.getCity()));
        target.setAddress(trimToNull(source.getAddress()));
        target.setLicenseNumber(trimToNull(source.getLicenseNumber()));
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}

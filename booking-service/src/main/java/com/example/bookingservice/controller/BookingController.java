package com.example.bookingservice.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.bookingservice.dto.BookingRequest;
import com.example.bookingservice.entity.Booking;
import com.example.bookingservice.service.BookingService;

@RestController
@RequestMapping("/bookings")
public class BookingController {

    @Autowired
    private BookingService service;

    @GetMapping
    public List<Booking> getBookings() {
        return service.getAllBookings();
    }

    @GetMapping("/{id}")
    public Booking getBookingById(@PathVariable Long id) {
        return service.getBookingById(id);
    }

    @PostMapping
    public ResponseEntity<Booking> createBooking(@RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createBooking(request));
    }

    @PutMapping("/{id}/start")
    public Booking startRental(@PathVariable Long id) {
        return service.startRental(id);
    }

    @PutMapping("/{id}/complete")
    public Booking completeRental(@PathVariable Long id) {
        return service.completeRental(id);
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<Map<String, String>> cancelBookingPut(@PathVariable Long id) {
        return ResponseEntity.ok(Map.of("message", service.cancelBooking(id)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> cancelBooking(@PathVariable Long id) {
        return ResponseEntity.ok(Map.of("message", service.cancelBooking(id)));
    }
}

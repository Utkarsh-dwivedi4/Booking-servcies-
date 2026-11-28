package com.example.bookingservice.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.bookingservice.entity.Booking;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findAllByOrderByIdDesc();

    List<Booking> findByCustomerIdOrderByIdDesc(Long customerId);

    List<Booking> findByCustomerNameIgnoreCaseOrderByIdDesc(String customerName);

    List<Booking> findByVehicleNumberAndStatusIn(String vehicleNumber, Collection<String> statuses);
}

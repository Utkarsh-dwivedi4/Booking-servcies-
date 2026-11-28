package com.example.vehicleservice.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.vehicleservice.entity.MaintenanceRecord;

/**
 * JPA repository for vehicle maintenance records.
 */
public interface MaintenanceRepository extends JpaRepository<MaintenanceRecord, Long> {

    List<MaintenanceRecord> findAllByOrderByScheduledDateDescIdDesc();

    List<MaintenanceRecord> findByVehicleNumberOrderByScheduledDateDescIdDesc(String vehicleNumber);
}

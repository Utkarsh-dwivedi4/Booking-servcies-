package com.example.vehicleservice.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.vehicleservice.dto.MaintenanceRequest;
import com.example.vehicleservice.entity.MaintenanceRecord;
import com.example.vehicleservice.service.MaintenanceService;

@RestController
@RequestMapping("/maintenance")
public class MaintenanceController {

    private final MaintenanceService maintenanceService;

    public MaintenanceController(MaintenanceService maintenanceService) {
        this.maintenanceService = maintenanceService;
    }

    @GetMapping
    public List<MaintenanceRecord> getAll() {
        return maintenanceService.getAllRecords();
    }

    @GetMapping("/{id}")
    public MaintenanceRecord getById(@PathVariable Long id) {
        return maintenanceService.getRecordById(id);
    }

    @GetMapping("/vehicle/{vehicleNumber}")
    public List<MaintenanceRecord> getByVehicle(@PathVariable String vehicleNumber) {
        return maintenanceService.getByVehicleNumber(vehicleNumber);
    }

    @PostMapping
    public ResponseEntity<MaintenanceRecord> create(@RequestBody MaintenanceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(maintenanceService.createRecord(request));
    }

    @PutMapping("/{id}/status")
    public MaintenanceRecord updateStatus(@PathVariable Long id, @RequestParam String status) {
        return maintenanceService.updateStatus(id, status);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        maintenanceService.deleteRecord(id);
        return ResponseEntity.ok(Map.of("message", "Maintenance record deleted"));
    }
}

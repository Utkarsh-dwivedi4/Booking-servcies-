package com.example.vehicleservice.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.vehicleservice.dto.VehicleRequest;
import com.example.vehicleservice.entity.Vehicle;
import com.example.vehicleservice.service.VehicleService;

@RestController
@RequestMapping("/vehicles")
public class VehicleController {

    @Autowired
    private VehicleService vehicleService;

    @GetMapping
    public List<Vehicle> getAllVehicles() {
        return vehicleService.getAllVehicles();
    }

    @GetMapping("/available")
    public List<Vehicle> getAvailableVehicles() {
        return vehicleService.getAvailableVehicles();
    }

    @GetMapping("/{id}")
    public Vehicle getVehicleById(@PathVariable Long id) {
        return vehicleService.getVehicleById(id);
    }

    @GetMapping("/number/{vehicleNumber}")
    public Vehicle getVehicleByNumber(@PathVariable String vehicleNumber) {
        return vehicleService.getVehicleByNumber(vehicleNumber);
    }

    @PostMapping
    public ResponseEntity<Vehicle> addVehicle(@RequestBody VehicleRequest vehicle) {
        return ResponseEntity.status(HttpStatus.CREATED).body(vehicleService.addVehicle(vehicle));
    }

    @PutMapping("/{id}")
    public Vehicle updateVehicle(@PathVariable Long id, @RequestBody VehicleRequest vehicle) {
        return vehicleService.updateVehicle(id, vehicle);
    }

    @PutMapping("/{vehicleNumber}/status")
    public Vehicle updateVehicleStatus(
            @PathVariable String vehicleNumber,
            @RequestParam String status) {
        return vehicleService.updateVehicleStatus(vehicleNumber, status);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteVehicle(@PathVariable Long id) {
        vehicleService.deleteVehicle(id);
        return ResponseEntity.ok(Map.of("message", "Vehicle deleted successfully"));
    }
}

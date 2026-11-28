package com.example.bookingservice.feign;

import java.util.List;
import java.util.Map;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "VEHICLE-SERVICE")
public interface VehicleClient {

    @GetMapping("/vehicles/available")
    List<Map<String, Object>> getAvailableVehicles();

    @GetMapping("/vehicles/number/{vehicleNumber}")
    Map<String, Object> getVehicleByNumber(@PathVariable("vehicleNumber") String vehicleNumber);

    @PutMapping("/vehicles/{vehicleNumber}/status")
    Map<String, Object> updateVehicleStatus(
            @PathVariable("vehicleNumber") String vehicleNumber,
            @RequestParam("status") String status);
}

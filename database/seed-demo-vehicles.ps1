# Idempotent demo vehicle seed script for DriveEase Fleet Operations
# Uses the real Vehicle Service POST /vehicles endpoint through API Gateway (port 8080)
param(
    [string]$GatewayUrl = "http://localhost:8080",
    [string]$Username = "admin",
    [string]$Password = "1234"
)

$ErrorActionPreference = "Stop"

Write-Host "Authenticating with API Gateway at $GatewayUrl..."
$login = Invoke-RestMethod -Uri "$GatewayUrl/auth/login" -Method POST -ContentType "application/json" -Body (@{
    username = $Username
    password = $Password
} | ConvertTo-Json)

$headers = @{ Authorization = "Bearer $($login.token)" }

$existing = Invoke-RestMethod -Uri "$GatewayUrl/vehicles" -Headers $headers
if ($existing -isnot [System.Array]) {
    $existing = if ($existing) { @($existing) } else { @() }
}
$existingNumbers = @($existing | ForEach-Object { $_.vehicleNumber.ToUpper() })

$demoVehicles = @(
    @{ vehicleNumber = "KA01AB2041"; type = "Hatchback";      manufacturer = "Maruti Suzuki"; model = "Swift";            fuelType = "Petrol"; seatingCapacity = 5;  dailyRate = 1600; status = "AVAILABLE" },
    @{ vehicleNumber = "MH12DE3412"; type = "Hatchback";      manufacturer = "Hyundai";       model = "Grand i10 Nios";   fuelType = "CNG";    seatingCapacity = 5;  dailyRate = 1550; status = "AVAILABLE" },
    @{ vehicleNumber = "DL03CA7789"; type = "Sedan";          manufacturer = "Honda";         model = "City";             fuelType = "Petrol"; seatingCapacity = 5;  dailyRate = 2400; status = "AVAILABLE" },
    @{ vehicleNumber = "TN09BH5521"; type = "Sedan";          manufacturer = "Maruti Suzuki"; model = "Dzire";            fuelType = "CNG";    seatingCapacity = 5;  dailyRate = 1950; status = "AVAILABLE" },
    @{ vehicleNumber = "MH02EF8834"; type = "SUV";            manufacturer = "Mahindra";      model = "XUV700";           fuelType = "Diesel"; seatingCapacity = 7;  dailyRate = 3800; status = "AVAILABLE" },
    @{ vehicleNumber = "KA05MN4190"; type = "SUV";            manufacturer = "Tata";          model = "Safari";           fuelType = "Diesel"; seatingCapacity = 7;  dailyRate = 3600; status = "AVAILABLE" },
    @{ vehicleNumber = "GJ01KL6623"; type = "MPV";            manufacturer = "Toyota";        model = "Innova Crysta";    fuelType = "Diesel"; seatingCapacity = 7;  dailyRate = 3400; status = "AVAILABLE" },
    @{ vehicleNumber = "UP16GH9012"; type = "MPV";            manufacturer = "Maruti Suzuki"; model = "Ertiga";           fuelType = "CNG";    seatingCapacity = 7;  dailyRate = 2600; status = "AVAILABLE" },
    @{ vehicleNumber = "HR55CV4410"; type = "Commercial Van"; manufacturer = "Force";         model = "Traveller 12S";    fuelType = "Diesel"; seatingCapacity = 12; dailyRate = 5200; status = "AVAILABLE" }
)

$added = 0
$skipped = 0

foreach ($v in $demoVehicles) {
    if ($existingNumbers -contains $v.vehicleNumber.ToUpper()) {
        Write-Host "SKIP (already exists): $($v.vehicleNumber)"
        $skipped++
        continue
    }
    $created = Invoke-RestMethod -Uri "$GatewayUrl/vehicles" -Method POST -Headers $headers -ContentType "application/json" -Body ($v | ConvertTo-Json)
    Write-Host "ADDED: $($created.vehicleNumber) - $($created.manufacturer) $($created.model) ($($created.type))"
    $added++
}

Write-Host "Done. Added: $added, Skipped: $skipped"

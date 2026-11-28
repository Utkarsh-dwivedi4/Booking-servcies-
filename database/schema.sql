-- DriveEase Fleet Operations MySQL 8.0 Schema (driveease_db)
CREATE DATABASE IF NOT EXISTS driveease_db;
USE driveease_db;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'USER'
);

CREATE TABLE IF NOT EXISTS vehicles (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    vehicle_number VARCHAR(20) NOT NULL UNIQUE,
    type VARCHAR(50) NOT NULL,
    manufacturer VARCHAR(60) NULL,
    model VARCHAR(60) NULL,
    fuel_type VARCHAR(30) NULL,
    seating_capacity INT NULL,
    daily_rate DECIMAL(10,2) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    updated_at DATETIME NULL
);

CREATE TABLE IF NOT EXISTS customers (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NULL,
    email VARCHAR(120) NULL,
    city VARCHAR(100) NULL,
    address VARCHAR(255) NULL,
    license_number VARCHAR(40) NULL,
    created_at DATETIME NULL
);

CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT NULL,
    customer_name VARCHAR(255),
    customer_phone VARCHAR(20) NULL,
    customer_email VARCHAR(120) NULL,
    pickup_location VARCHAR(255),
    vehicle_number VARCHAR(255),
    start_date DATE NULL,
    end_date DATE NULL,
    total_amount DECIMAL(10,2) NULL,
    status VARCHAR(255),
    created_at DATETIME NULL,
    updated_at DATETIME NULL
);

CREATE TABLE IF NOT EXISTS maintenance_records (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    vehicle_number VARCHAR(20) NOT NULL,
    service_type VARCHAR(100) NOT NULL,
    description VARCHAR(500) NULL,
    service_center VARCHAR(120) NULL,
    cost DECIMAL(10,2) NULL,
    scheduled_date DATE NOT NULL,
    completed_date DATE NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    created_at DATETIME NULL
);

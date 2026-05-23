const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const User = require('../models/User');
const Room = require('../models/Room');
const Guest = require('../models/Guest');
const AuditLog = require('../models/AuditLog');

const seedDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB for seeding...');

        // Clear existing data
        await User.deleteMany({});
        await Room.deleteMany({});
        await Guest.deleteMany({});
        await AuditLog.deleteMany({});
        console.log('Cleared existing data');

        // Create Admin user
        const admin = await User.create({
            email: process.env.ADMIN_EMAIL || 'admin@stayflow.com',
            password: process.env.ADMIN_PASSWORD || 'Admin123!',
            firstName: process.env.ADMIN_FIRST_NAME || 'System',
            lastName: process.env.ADMIN_LAST_NAME || 'Administrator',
            role: 'admin',
            isVerified: true
        });
        console.log(`Admin created: ${admin.email}`);

        // Create Receptionist
        const receptionist = await User.create({
            email: 'reception@stayflow.com',
            password: 'Reception123!',
            firstName: 'Front',
            lastName: 'Desk',
            role: 'receptionist',
            isVerified: true
        });
        console.log(`Receptionist created: ${receptionist.email}`);

        // Create Manager
        const manager = await User.create({
            email: 'manager@stayflow.com',
            password: 'Manager123!',
            firstName: 'Hotel',
            lastName: 'Manager',
            role: 'manager',
            isVerified: true
        });
        console.log(`Manager created: ${manager.email}`);

        // Create Rooms
        const rooms = [];
        const roomTypes = ['standard', 'standard', 'deluxe', 'standard', 'suite'];
        const roomPrices = { standard: 50, deluxe: 90, suite: 150, presidential: 300, family: 120 };
        const amenitiesMap = {
            standard: ['wifi', 'tv', 'air_conditioning'],
            deluxe: ['wifi', 'tv', 'air_conditioning', 'minibar', 'safe'],
            suite: ['wifi', 'tv', 'air_conditioning', 'minibar', 'safe', 'balcony', 'room_service'],
            presidential: ['wifi', 'tv', 'air_conditioning', 'minibar', 'safe', 'balcony', 'jacuzzi', 'ocean_view', 'room_service'],
            family: ['wifi', 'tv', 'air_conditioning', 'safe']
        };

        for (let floor = 1; floor <= 3; floor++) {
            for (let room = 1; room <= 8; room++) {
                const roomNumber = floor * 100 + room;
                const typeIndex = (floor - 1 + room) % roomTypes.length;
                const type = roomTypes[typeIndex];
                const basePrice = roomPrices[type];
                const price = basePrice + (floor - 1) * 10 + Math.floor(Math.random() * 20);
                const statuses = [1, 1, 1, 2, 2, 3, 1, 1];
                const status = statuses[room - 1];

                rooms.push({
                    roomNumber,
                    floor,
                    type,
                    price,
                    status,
                    isOnline: true,
                    capacity: type === 'suite' ? 4 : type === 'family' ? 6 : 2,
                    amenities: amenitiesMap[type],
                    description: `${type.charAt(0).toUpperCase() + type.slice(1)} room on floor ${floor}`
                });
            }
        }

        const createdRooms = await Room.insertMany(rooms);
        console.log(`${createdRooms.length} rooms created`);

        // Create sample guests
        const guests = await Guest.insertMany([
            {
                firstName: 'John', lastName: 'Smith', email: 'john@example.com',
                phone: '+1234567890', nationality: 'USA', idType: 'passport', idNumber: 'US123456'
            },
            {
                firstName: 'Marie', lastName: 'Dupont', email: 'marie@example.com',
                phone: '+33123456789', nationality: 'France', idType: 'passport', idNumber: 'FR789012'
            },
            {
                firstName: 'James', lastName: 'Brown', email: 'james@example.com',
                phone: '+44123456789', nationality: 'UK', idType: 'passport', idNumber: 'UK345678'
            },
            {
                firstName: 'Amara', lastName: 'Uwimana', email: 'amara@example.com',
                phone: '+250788123456', nationality: 'Rwanda', idType: 'national_id', idNumber: 'RW901234'
            },
            {
                firstName: 'Chen', lastName: 'Wei', email: 'chen@example.com',
                phone: '+86123456789', nationality: 'China', idType: 'passport', idNumber: 'CN567890'
            }
        ]);
        console.log(`${guests.length} sample guests created`);

        // Create audit log entry
        await AuditLog.create({
            user: admin._id,
            actionType: 'system',
            description: 'Database seeded with initial data',
            entityType: 'system'
        });

        console.log('\nDatabase seeded successfully!');
        console.log('---');
        console.log('Admin login: admin@stayflow.com / Admin123!');
        console.log('Receptionist login: reception@stayflow.com / Reception123!');
        console.log('Manager login: manager@stayflow.com / Manager123!');

        process.exit(0);
    } catch (error) {
        console.error('Seeding error:', error);
        process.exit(1);
    }
};

seedDatabase();

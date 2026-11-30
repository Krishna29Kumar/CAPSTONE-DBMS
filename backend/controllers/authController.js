import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findUser, createUser, getLocations, findHospitalByName } from '../models/authModel.js';
import { env } from '../config/env.js';
import { ok, fail } from '../utils/response.js';

export async function login(req, res, next) {
  try {
    const user = await findUser(req.body.email);
    if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      return fail(res, 401, 'Email or password is incorrect');
    }
    delete user.password_hash;
    const token = jwt.sign(user, env.jwtSecret, { expiresIn: '12h' });
    ok(res, { token, user }, 'Welcome back');
  } catch (e) {
    next(e);
  }
}

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      role,
      address,
      address_village,
      village_id,
      block_id,
      license_no,
      phone,
      gender,
      date_of_birth,
      hospital_type,
      hospital_name,
      hospital_id,
      emergency_helpline,
      total_beds,
      available_beds,
      icu_beds
    } = req.body;

    // Doctor hospital validation: must be registered in database
    if (role === 'doctor') {
      const hName = (hospital_name || '').trim();
      if (!hName && !hospital_id) {
        return fail(res, 400, 'Hospital Name is required for Doctor registration.');
      }
      if (hName) {
        const hosp = await findHospitalByName(hName);
        if (!hosp) {
          return fail(res, 404, 'Hospital not registered. Please register it first.');
        }
      }
    }

    // Check if email is already taken
    const existing = await findUser(email);
    if (existing) {
      return fail(res, 409, 'An account with this email address already exists.');
    }

    // Hash the password with bcrypt
    const password_hash = await bcrypt.hash(password, 10);

    // Insert user and corresponding relational records into MySQL
    const newUser = await createUser({
      name,
      email,
      password_hash,
      role,
      address: address || address_village,
      village_name: req.body.village_name || address_village || address,
      block_name: req.body.block_name,
      designation: req.body.designation,
      village_id: village_id ? Number(village_id) : null,
      block_id: block_id ? Number(block_id) : null,
      license_no,
      phone,
      gender,
      date_of_birth,
      hospital_type,
      hospital_name,
      hospital_id,
      emergency_helpline,
      total_beds,
      available_beds,
      icu_beds
    });

    // Generate JWT token
    const token = jwt.sign(newUser, env.jwtSecret, { expiresIn: '12h' });

    res.status(201).json({
      success: true,
      data: { token, user: newUser },
      message: 'Account created successfully! Welcome to Village Health Tracker.'
    });
  } catch (e) {
    next(e);
  }
}

export async function locations(req, res, next) {
  try {
    const locs = await getLocations();
    ok(res, locs, 'Locations retrieved');
  } catch (e) {
    next(e);
  }
}

export function me(req, res) {
  ok(res, req.user);
}

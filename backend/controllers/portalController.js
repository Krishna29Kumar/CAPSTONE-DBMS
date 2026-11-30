import * as model from '../models/portalModel.js';
import { ok } from '../utils/response.js';

export const getDashboard = async (req, res, next) => {
  try {
    const [members, metrics, appointments, camps, registrations, hospital, villages, doctors] = await Promise.all([
      model.dashboard(req.user),
      model.metrics(req.user),
      model.appointments(req.user),
      model.camps(req.user),
      model.getCampRegistrations(req.user),
      req.user.role === 'hospital' ? model.getHospitalInfo(req.user) : Promise.resolve(null),
      model.getVillages(req.user),
      ['hospital', 'manager'].includes(req.user.role) ? model.getHospitalDoctors(req.user.hospital_id) : Promise.resolve([])
    ]);
    ok(res, { members, metrics, appointments, camps, registrations, hospital, villages, doctors });
  } catch (e) {
    next(e);
  }
};

export const getCamps = async (req, res, next) => {
  try {
    ok(res, await model.camps(req.user));
  } catch (e) {
    next(e);
  }
};

export const makeCamp = async (req, res, next) => {
  try {
    const camp = await model.createCamp(req.body, req.user);
    ok(res, camp, 'Health Campaign launched successfully');
  } catch (e) {
    next(e);
  }
};

export const recordDose = async (req, res, next) => {
  try {
    ok(res, { id: await model.recordDose(req.body, req.user) }, 'Dose recorded');
  } catch (e) {
    next(e);
  }
};

export const getWarehouseAnalytics = async (req, res, next) => {
  try {
    ok(res, await model.warehouseAnalytics(req.user));
  } catch (e) {
    next(e);
  }
};

export const addFamilyMember = async (req, res, next) => {
  try {
    const member = await model.addMember(req.body, req.user);
    ok(res, member, 'Family member added successfully');
  } catch (e) {
    next(e);
  }
};

export const registerForCamp = async (req, res, next) => {
  try {
    const regId = await model.joinCamp(req.body, req.user);
    ok(res, { id: regId }, 'Successfully registered for the health campaign');
  } catch (e) {
    next(e);
  }
};

export const updateHospitalProfile = async (req, res, next) => {
  try {
    const hosp = await model.getHospitalInfo(req.user);
    if (!hosp) return res.status(404).json({ success: false, message: 'Hospital profile not found' });
    await model.updateHospitalInfo(hosp.id, req.body);
    ok(res, await model.getHospitalInfo(req.user), 'Hospital profile updated successfully');
  } catch (e) {
    next(e);
  }
};

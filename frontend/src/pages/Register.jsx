import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Activity, HeartPulse, UserRound, Stethoscope, Building2, Hospital, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function validateEmailValue(val) {
  const v = val.trim();
  if (!v) return { valid: false, message: 'Email address is required' };
  if (!EMAIL_REGEX.test(v)) {
    return { valid: false, message: 'Invalid email! Enter a valid mail like name@example.com' };
  }
  return { valid: true, message: 'Valid Email' };
}

function validateMobileValue(val) {
  const v = val.trim();
  if (!v) return { valid: false, message: 'Mobile number is required' };
  if (!/^\d+$/.test(v)) {
    return { valid: false, message: 'Invalid mobile! Only 0-9 digits allowed' };
  }
  if (!/^[6-9]/.test(v)) {
    return { valid: false, message: 'Invalid mobile! Must start after 5 (6, 7, 8, or 9)' };
  }
  if (v.length !== 10) {
    return { valid: false, message: `Invalid mobile! Must be 10 digits (${v.length}/10)` };
  }
  return { valid: true, message: 'Valid Mobile Number' };
}

const roleOptions = [
  {
    role: 'user',
    title: 'Patient / Family',
    desc: 'Citizen portal for tracking family doses, schedules & village camps',
    icon: UserRound
  },
  {
    role: 'doctor',
    title: 'Doctor',
    desc: 'Clinical portal for recording doses, appointments & village care',
    icon: Stethoscope
  },
  {
    role: 'manager',
    title: 'Block Manager / Village Head',
    desc: 'Village leadership & administration to track health camps, scheduling hospitals & attending doctors',
    icon: Building2
  },
  {
    role: 'hospital',
    title: 'Hospital',
    desc: 'Healthcare facility managing bed counts, emergency lines & vaccination drives',
    icon: Hospital
  }
];

export default function Register() {
  const [role, setRole] = useState('user');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [addressVillage, setAddressVillage] = useState('');
  const [blockName, setBlockName] = useState('');
  const [villageName, setVillageName] = useState('');
  const [managerDesignation, setManagerDesignation] = useState('Village Head (Sarpanch)');
  const [officeId, setOfficeId] = useState('');
  const [licenseNo, setLicenseNo] = useState('');
  const [hospitalType, setHospitalType] = useState('District Hospital');
  const [totalBeds, setTotalBeds] = useState('150');
  const [emergencyHelpline, setEmergencyHelpline] = useState('');
  const [gender, setGender] = useState('female');
  const [dob, setDob] = useState('1998-05-15');
  const [doctorHospitalName, setDoctorHospitalName] = useState('');
  const [registeredHospitals, setRegisteredHospitals] = useState([]);

  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const { register, busy } = useAuth();
  const nav = useNavigate();

  const emailCheck = validateEmailValue(email);
  const mobileCheck = validateMobileValue(phone);
  const showEmailStatus = email.length > 0 || submitted;
  const showMobileStatus = phone.length > 0 || submitted;

  useEffect(() => {
    api.get('/auth/locations')
      .then(res => {
        if (res.data?.hospitals) {
          setRegisteredHospitals(res.data.hospitals);
        }
      })
      .catch(() => {});
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSubmitted(true);

    if (!name.trim() || name.trim().length < 2) {
      setError('Full name must be at least 2 characters long.');
      return;
    }

    if (!emailCheck.valid) {
      setError(emailCheck.message);
      return;
    }

    if (!mobileCheck.valid) {
      setError(mobileCheck.message);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!addressVillage.trim()) {
      setError('Address & Village is required.');
      return;
    }

    if ((role === 'doctor' || role === 'hospital') && !licenseNo.trim()) {
      setError('License / Registration Number is required.');
      return;
    }

    if (role === 'manager' && (!villageName.trim() || !blockName.trim())) {
      setError('Village / Gram Panchayat Name and Block Name are required.');
      return;
    }

    if (role === 'hospital' && !emergencyHelpline.trim()) {
      setError('Emergency Helpline / Ambulance number is required.');
      return;
    }

    if (role === 'doctor') {
      const hName = doctorHospitalName.trim();
      if (!hName) {
        setError('Hospital Name is required for Doctor registration');
        return;
      }
      if (registeredHospitals.length > 0) {
        const match = registeredHospitals.some(
          h => h.name.toLowerCase().trim() === hName.toLowerCase().trim() ||
               hName.toLowerCase().includes(h.name.toLowerCase().trim()) ||
               h.name.toLowerCase().trim().includes(hName.toLowerCase().trim())
        );
        if (!match) {
          setError('Hospital not registered. Please register it first.');
          return;
        }
      }
    }

    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        address: addressVillage || undefined,
        address_village: (role === 'manager' ? (villageName || addressVillage) : addressVillage) || undefined,
        village_name: role === 'manager' ? (villageName || addressVillage || undefined) : undefined,
        block_name: role === 'manager' ? (blockName || undefined) : undefined,
        designation: role === 'manager' ? managerDesignation : undefined,
        phone: phone.trim(),
        license_no: (role === 'doctor' || role === 'hospital') ? licenseNo || undefined : (role === 'manager' ? officeId || undefined : undefined),
        hospital_name: role === 'doctor' ? doctorHospitalName.trim() : undefined,
        hospital_type: role === 'hospital' ? hospitalType : undefined,
        total_beds: role === 'hospital' ? Number(totalBeds) || 100 : undefined,
        emergency_helpline: role === 'hospital' ? emergencyHelpline || phone.trim() : undefined,
        gender: role === 'user' ? gender : undefined,
        date_of_birth: role === 'user' ? dob : undefined
      };

      const user = await register(payload);
      nav(`/${user.role}`);
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your inputs.');
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-health-50 via-white to-emerald-100 pb-16">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6">
        <Link to="/" className="flex items-center gap-3">
          <div className="rounded-xl bg-health-600 p-2 text-white">
            <Activity />
          </div>
          <div className="text-xl font-bold text-slate-800">Village Health Tracker</div>
        </Link>
        <Link
          to="/"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Sign In
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-5 pt-4">
        <div className="text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-semibold text-health-800">
            <HeartPulse size={15} /> Join the Village Healthcare Network
          </div>
          <h1 className="text-3xl font-extrabold text-slate-800 md:text-4xl">
            Create your account
          </h1>
          <p className="mt-2 text-slate-600">
            Select your role to get started with instant JWT authentication and secure database integration.
          </p>
        </div>

        <form onSubmit={submit} noValidate className="card mt-8 p-6 md:p-8">
          {/* Role Selection */}
          <label className="mb-3 block text-sm font-bold text-slate-700">
            I am registering as:
          </label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {roleOptions.map(opt => {
              const Icon = opt.icon;
              const isSelected = role === opt.role;
              return (
                <button
                  type="button"
                  key={opt.role}
                  onClick={() => setRole(opt.role)}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-health-600 bg-health-50/50 ring-2 ring-health-500'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className={`rounded-xl p-2.5 ${isSelected ? 'bg-health-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    <Icon size={20} />
                  </div>
                  <div className="mt-3 font-bold text-slate-800">{opt.title}</div>
                  <div className="mt-1 text-xs text-slate-500">{opt.desc}</div>
                </button>
              );
            })}
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <h2 className="mb-4 text-base font-bold text-slate-800">
              {role === 'hospital' ? 'Hospital Details & Authority Credentials' : 'Personal & Account Details'}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  {role === 'hospital' ? 'Hospital Name' : 'Full Name'}
                </label>
                <input
                  required
                  type="text"
                  placeholder={role === 'hospital' ? 'e.g. Nandurbar District Civil Hospital' : 'e.g. Pooja Patil'}
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-sm font-medium text-slate-700">Email Address</label>
                  {showEmailStatus && emailCheck.valid && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                      <CheckCircle2 size={12} /> {emailCheck.message}
                    </span>
                  )}
                </div>
                {showEmailStatus && !emailCheck.valid && (
                  <div className="mb-1.5 flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200">
                    <AlertCircle size={13} className="shrink-0" />
                    <span>{emailCheck.message}</span>
                  </div>
                )}
                <input
                  required
                  type="email"
                  placeholder={role === 'hospital' ? 'hospital@villagehealth.in' : 'name@villagehealth.in'}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={`min-h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition ${
                    showEmailStatus
                      ? emailCheck.valid
                        ? 'border-emerald-500 bg-emerald-50/20 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100'
                        : 'border-red-500 bg-red-50/20 focus:border-red-600 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-200 focus:border-health-500 focus:ring-2 focus:ring-health-100'
                  }`}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
                <input
                  required
                  type="password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Confirm Password</label>
                <input
                  required
                  type="password"
                  placeholder="Re-type password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-sm font-medium text-slate-700">
                    {role === 'hospital' ? 'Hospital Mobile Number' : 'Mobile Number'}
                  </label>
                  {showMobileStatus && mobileCheck.valid && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                      <CheckCircle2 size={12} /> {mobileCheck.message}
                    </span>
                  )}
                </div>
                {showMobileStatus && !mobileCheck.valid && (
                  <div className="mb-1.5 flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200">
                    <AlertCircle size={13} className="shrink-0" />
                    <span>{mobileCheck.message}</span>
                  </div>
                )}
                <input
                  required
                  type="tel"
                  placeholder="10 digits starting 6-9 (e.g. 9876543210)"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className={`min-h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition ${
                    showMobileStatus
                      ? mobileCheck.valid
                        ? 'border-emerald-500 bg-emerald-50/20 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100'
                        : 'border-red-500 bg-red-50/20 focus:border-red-600 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-200 focus:border-health-500 focus:ring-2 focus:ring-health-100'
                  }`}
                />
              </div>

              {/* Address input */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  {role === 'hospital' ? 'Hospital Address & Location' : 'Address & Village'}
                </label>
                <input
                  required
                  type="text"
                  placeholder={
                    role === 'hospital'
                      ? 'e.g. Station Road, Civil Hospital Complex, Nandurbar - 425412'
                      : 'e.g. House No. 12, Near Primary School, Koranit Village'
                  }
                  value={addressVillage}
                  onChange={e => setAddressVillage(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                />
              </div>

              {/* License Number for Doctor or Hospital */}
              {(role === 'doctor' || role === 'hospital') && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    {role === 'hospital' ? 'Hospital License / Registration Number' : 'Medical License Number'}
                  </label>
                  <input
                    required
                    type="text"
                    placeholder={role === 'hospital' ? 'e.g. MAH-NDB-HOSP-2024-001' : 'e.g. MH-MED-2026-08'}
                    value={licenseNo}
                    onChange={e => setLicenseNo(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                  />
                </div>
              )}

              {/* Doctor specific: Hospital Name with database matching */}
              {role === 'doctor' && (
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Hospital Name <span className="text-red-500">*</span> (Must be registered in the system)
                    </label>
                    {registeredHospitals.length > 0 && (
                      <span className="text-xs text-emerald-700 font-semibold">
                        ✓ {registeredHospitals.length} Registered Hospitals
                      </span>
                    )}
                  </div>
                  <input
                    required
                    type="text"
                    list="hospital-suggestions"
                    placeholder="e.g. Nandurbar District Civil Hospital"
                    value={doctorHospitalName}
                    onChange={e => {
                      setDoctorHospitalName(e.target.value);
                      if (error) setError('');
                    }}
                    className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                  />
                  <datalist id="hospital-suggestions">
                    {registeredHospitals.map(h => (
                      <option key={h.id} value={h.name}>
                        {h.name} ({h.hospital_type})
                      </option>
                    ))}
                  </datalist>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-medium">Registered Hospitals:</span>
                    {registeredHospitals.map(h => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          setDoctorHospitalName(h.name);
                          if (error) setError('');
                        }}
                        className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition"
                      >
                        {h.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Hospital specific attributes */}
              {role === 'hospital' && (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Hospital Type</label>
                    <select
                      value={hospitalType}
                      onChange={e => setHospitalType(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                    >
                      <option value="District Hospital">District Hospital</option>
                      <option value="Sub-District Hospital">Sub-District Hospital</option>
                      <option value="Community Health Center (CHC)">Community Health Center (CHC)</option>
                      <option value="Primary Health Center (PHC)">Primary Health Center (PHC)</option>
                      <option value="Private Multispecialty">Private Multispecialty</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Total Bed Capacity</label>
                    <input
                      required
                      type="number"
                      min="1"
                      placeholder="e.g. 150"
                      value={totalBeds}
                      onChange={e => setTotalBeds(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Emergency Helpline / Ambulance</label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. 108 / 02564-222108"
                      value={emergencyHelpline}
                      onChange={e => setEmergencyHelpline(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                    />
                  </div>
                </>
              )}

              {/* Form fields for Block Manager / Village Head */}
              {role === 'manager' && (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Leadership Designation / Post
                    </label>
                    <select
                      value={managerDesignation}
                      onChange={e => setManagerDesignation(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                    >
                      <option value="Village Head (Sarpanch)">Village Head (Sarpanch / Gram Pradhan)</option>
                      <option value="Gram Sevak / Panchayat Secretary">Gram Sevak / Panchayat Secretary</option>
                      <option value="Block Development Officer (BDO)">Block Development Officer (BDO)</option>
                      <option value="Block Health Officer / Manager">Block Health Officer / Manager</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Village / Gram Panchayat Name
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Koranit / Khapar / Kathi"
                        value={villageName}
                        onChange={e => setVillageName(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Block / Taluka Name
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Nandurbar / Shahada / Taloda"
                        value={blockName}
                        onChange={e => setBlockName(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Gram Panchayat Office / Registration ID (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. GP-NDB-2024-042 or BDO-OFFICE-01"
                      value={officeId}
                      onChange={e => setOfficeId(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                    />
                  </div>
                </>
              )}

              {role === 'user' && (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Gender</label>
                    <select
                      value={gender}
                      onChange={e => setGender(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                    >
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Date of Birth</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={e => setDob(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-health-600 font-semibold text-white shadow-md transition hover:bg-health-700 disabled:opacity-60"
          >
            {busy ? 'Registering...' : 'REGISTER'}
          </button>

          <p className="mt-4 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/" className="font-semibold text-health-600 hover:underline">
              Sign In here
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}

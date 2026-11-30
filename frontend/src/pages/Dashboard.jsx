import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MetricCard from '../components/MetricCard';
import Status from '../components/Status';
import CampCalendar from '../components/CampCalendar';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import {
  Download,
  Search,
  Printer,
  CalendarPlus,
  UserPlus,
  X,
  Check,
  HeartPulse,
  CheckCircle2,
  ClipboardCheck,
  Calendar as CalendarIcon,
  Hospital,
  BedDouble,
  PhoneCall,
  MapPin,
  Users,
  Package,
  Target,
  Clock,
  Stethoscope,
  Sparkles,
  ArrowUpDown,
  Droplet,
  User,
  Filter
} from 'lucide-react';

function calculateAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

export default function Dashboard({ section = 'overview' }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Sort and Filter States for Family Members & Member Directory Table
  const [sortBy, setSortBy] = useState('default'); // 'default', 'age_asc', 'age_desc', 'blood_group', 'name_asc'
  const [filterBlood, setFilterBlood] = useState('all'); // 'all', 'A+', 'B+', etc.
  const [filterAgeGroup, setFilterAgeGroup] = useState('all'); // 'all', '0-5', '6-18', '19-59', '60+'

  // Camp Filters for Block Manager / Village Head
  const [campSearch, setCampSearch] = useState('');
  const [campHospFilter, setCampHospFilter] = useState('all');

  // Hospital Bed Capacity Modal State
  const [showBedModal, setShowBedModal] = useState(false);
  const [bedForm, setBedForm] = useState({
    total_beds: 150,
    available_beds: 42,
    icu_beds: 12,
    emergency_helpline: '108 / +91 2564 222108'
  });
  const [bedSubmitting, setBedSubmitting] = useState(false);

  // Add Family Member Modal State
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [newMember, setNewMember] = useState({
    first_name: '',
    last_name: '',
    gender: 'female',
    date_of_birth: '2005-01-01',
    relationship: 'son',
    blood_group: 'B+',
    pregnant: false
  });
  const [memberSubmitting, setMemberSubmitting] = useState(false);
  const [memberError, setMemberError] = useState('');

  // Join Campaign Modal State
  const [showCampModal, setShowCampModal] = useState(false);
  const [campForm, setCampForm] = useState({
    camp_id: '',
    member_id: '',
    member_name: '',
    phone: '',
    age: '',
    gender: 'female'
  });
  const [campSubmitting, setCampSubmitting] = useState(false);
  const [campError, setCampError] = useState('');

  // Hospital Launch Campaign Modal State
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [launchSubmitting, setLaunchSubmitting] = useState(false);
  const [launchError, setLaunchError] = useState('');
  const [launchForm, setLaunchForm] = useState({
    title: 'Pulse Polio Mega Immunization Drive',
    campaign_type: 'Polio Pulse Immunization Drive',
    village_id: '',
    venue: 'Gram Panchayat Hall / Health Sub-Center',
    camp_date: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
    timing: '09:00 AM - 04:00 PM',
    target_doses: 150,
    target_age_group: 'Infants & Children (0-5 Years)',
    required_staff: '2 Medical Officers, 3 ANMs/Nurses, 4 ASHA Workers',
    required_supplies: 'Cold-chain vaccine carriers, Ice packs, 0.5ml auto-disable syringes, Paracetamol syrup, BP apparatus, First-aid kit',
    assigned_doctor_id: '',
    assigned_doctor_name: ''
  });

  useEffect(() => {
    let active = true;
    setData(null);
    setErr('');
    api.get(section === 'analytics' ? '/hospital/analytics' : `/${user.role}/dashboard`)
      .then(r => {
        if (active) {
          setData(r.data);
          if (r.data?.camps?.length > 0) {
            setCampForm(prev => ({ ...prev, camp_id: r.data.camps[0].id }));
          }
          if (r.data?.villages?.length > 0) {
            setLaunchForm(prev => prev.village_id ? prev : ({ ...prev, village_id: r.data.villages[0].id }));
          }
          if (r.data?.hospital) {
            setBedForm({
              total_beds: r.data.hospital.total_beds || 150,
              available_beds: r.data.hospital.available_beds ?? 42,
              icu_beds: r.data.hospital.icu_beds || 12,
              emergency_helpline: r.data.hospital.emergency_helpline || '108 / +91 2564 222108'
            });
          }
        }
      })
      .catch(e => active && setErr(e.message || 'Unable to load data'));
    return () => { active = false; };
  }, [user.role, section]);

  // Handle Hospital Bed Capacity update
  async function handleUpdateBeds(e) {
    e.preventDefault();
    setBedSubmitting(true);
    try {
      const res = await api.put('/hospital/profile', {
        total_beds: Number(bedForm.total_beds),
        available_beds: Number(bedForm.available_beds),
        icu_beds: Number(bedForm.icu_beds),
        emergency_helpline: bedForm.emergency_helpline
      });
      setData(prev => prev ? {
        ...prev,
        hospital: { ...(prev.hospital || {}), ...res.data }
      } : prev);
      setShowBedModal(false);
      setSuccessMsg('Hospital bed capacity & helpline updated in database!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(err.message || 'Failed to update hospital details');
    } finally {
      setBedSubmitting(false);
    }
  }

  // Handle Add Family Member submission
  async function handleAddMember(e) {
    e.preventDefault();
    setMemberError('');
    setMemberSubmitting(true);
    try {
      const res = await api.post(`/${user.role}/members`, newMember);
      const added = res.data;
      setData(prev => {
        if (!prev) return prev;
        const updatedMembers = [added, ...(prev.members || [])];
        const updatedMetrics = {
          ...prev.metrics,
          members: (prev.metrics?.members || 0) + 1
        };
        return { ...prev, members: updatedMembers, metrics: updatedMetrics };
      });
      setShowMemberModal(false);
      setSuccessMsg(`Family member ${newMember.first_name} added successfully!`);
      setTimeout(() => setSuccessMsg(''), 4000);
      setNewMember({
        first_name: '',
        last_name: '',
        gender: 'female',
        date_of_birth: '2005-01-01',
        relationship: 'son',
        blood_group: 'B+',
        pregnant: false
      });
    } catch (error) {
      setMemberError(error.message || 'Failed to add family member');
    } finally {
      setMemberSubmitting(false);
    }
  }

  // Handle Join Campaign submission
  async function handleJoinCamp(e) {
    e.preventDefault();
    setCampError('');
    setCampSubmitting(true);
    try {
      const res = await api.post(`/${user.role}/camps/join`, {
        ...campForm,
        camp_id: Number(campForm.camp_id),
        age: Number(campForm.age)
      });
      const selectedCamp = (data?.camps || []).find(c => c.id === Number(campForm.camp_id));
      const newReg = {
        id: res.data?.id || Date.now(),
        camp_id: Number(campForm.camp_id),
        camp_title: selectedCamp?.title || 'Outreach Camp',
        camp_date: selectedCamp?.camp_date || new Date().toISOString(),
        village_name: selectedCamp?.village_name || '',
        member_name: campForm.member_name,
        phone: campForm.phone,
        age: Number(campForm.age),
        gender: campForm.gender,
        created_at: new Date().toISOString()
      };
      setData(prev => prev ? {
        ...prev,
        registrations: [newReg, ...(prev.registrations || [])]
      } : prev);
      setShowCampModal(false);
      setSuccessMsg(`Registered ${campForm.member_name} for "${selectedCamp?.title || 'the campaign'}"! Shown in your Joined Campaigns below.`);
      setTimeout(() => setSuccessMsg(''), 6000);
      setCampForm(prev => ({
        ...prev,
        member_id: '',
        member_name: '',
        phone: '',
        age: '',
        gender: 'female'
      }));
    } catch (error) {
      setCampError(error.message || 'Failed to join campaign');
    } finally {
      setCampSubmitting(false);
    }
  }

  // Auto-populate camp form when choosing an existing family member
  function handleMemberSelectForCamp(mId) {
    if (!mId) {
      setCampForm(prev => ({ ...prev, member_id: '', member_name: '' }));
      return;
    }
    const mem = (data?.members || []).find(m => m.id === Number(mId));
    if (mem) {
      const birthYear = new Date(mem.date_of_birth).getFullYear();
      const calcAge = Math.max(0, new Date().getFullYear() - birthYear);
      setCampForm(prev => ({
        ...prev,
        member_id: mem.id,
        member_name: `${mem.first_name} ${mem.last_name}`.trim(),
        gender: mem.gender || 'female',
        age: calcAge || 20
      }));
    }
  }

  // Open Join Camp Modal with specific camp preselected
  function openJoinModalForCamp(targetCamp) {
    if (targetCamp?.id) {
      setCampForm(prev => ({
        ...prev,
        camp_id: targetCamp.id
      }));
    }
    setShowCampModal(true);
  }

  // Handle Launch Outreach Campaign submission (Hospital Authority / Manager)
  async function handleLaunchCampaign(e) {
    e.preventDefault();
    setLaunchError('');
    setLaunchSubmitting(true);
    try {
      const res = await api.post(`/${user.role}/camps`, {
        ...launchForm,
        target_doses: Number(launchForm.target_doses),
        village_id: launchForm.village_id ? Number(launchForm.village_id) : undefined
      });
      const newCamp = res.data;
      setData(prev => prev ? {
        ...prev,
        camps: [newCamp, ...(prev.camps || [])]
      } : prev);
      setShowLaunchModal(false);
      setSuccessMsg(`Campaign "${launchForm.title}" launched successfully and scheduled on the calendar!`);
      setTimeout(() => setSuccessMsg(''), 5000);
      setLaunchForm(prev => ({
        ...prev,
        title: '',
        camp_date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
        assigned_doctor_id: '',
        assigned_doctor_name: ''
      }));
    } catch (error) {
      setLaunchError(error.message || 'Failed to launch campaign');
    } finally {
      setLaunchSubmitting(false);
    }
  }

  if (!data && !err) {
    return (
      <div className="animate-pulse">
        <div className="mb-6 h-8 w-56 rounded bg-slate-200" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-28 rounded-2xl bg-white" />
          <div className="h-28 rounded-2xl bg-white" />
          <div className="h-28 rounded-2xl bg-white" />
        </div>
        <div className="mt-5 h-72 rounded-2xl bg-white" />
      </div>
    );
  }

  if (err) {
    return (
      <div role="alert" className="card p-6 text-red-700">
        {err}. Check that the API and MySQL database are running.
      </div>
    );
  }

  if (section === 'analytics') {
    return (
      <div className="card p-5">
        <h1 className="text-2xl font-bold">Warehouse analytics</h1>
        <p className="mb-4 text-sm text-slate-500">
          District vaccination doses grouped from the warehouse fact table. Load it with CALL sp_load_warehouse().
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase text-slate-400">
                <th className="py-3">Village</th>
                <th>Vaccine</th>
                <th>Doses</th>
              </tr>
            </thead>
            <tbody>
              {(data || []).map((row, i) => (
                <tr className="border-b" key={i}>
                  <td className="py-3">{row.village_name}</td>
                  <td>{row.vaccine_name}</td>
                  <td>{row.doses}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.length && (
            <p className="py-8 text-center text-slate-500">
              Warehouse is empty. Run CALL sp_load_warehouse() after seeding.
            </p>
          )}
        </div>
      </div>
    );
  }

  const people = data.members || [];
  const appointments = data.appointments || [];
  const camps = data.camps || [];
  const registrations = data.registrations || [];

  // Filtered and sorted members/residents
  const shown = people
    .filter(m => {
      // 1. Text search
      const text = `${m.first_name} ${m.last_name} ${m.household_code || ''} ${m.village_name || ''} ${m.relationship || ''}`.toLowerCase();
      if (query && !text.includes(query.toLowerCase())) return false;

      // 2. Blood group filter ("sirf unhi ka data dikhaye")
      if (filterBlood !== 'all') {
        if ((m.blood_group || '').toUpperCase() !== filterBlood.toUpperCase()) {
          return false;
        }
      }

      // 3. Age group filter
      const age = calculateAge(m.date_of_birth);
      if (filterAgeGroup === '0-5' && (age === null || age > 5)) return false;
      if (filterAgeGroup === '6-18' && (age === null || age < 6 || age > 18)) return false;
      if (filterAgeGroup === '19-59' && (age === null || age < 19 || age > 59)) return false;
      if (filterAgeGroup === '60+' && (age === null || age < 60)) return false;

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'age_asc') {
        // Younger first (birthdate latest)
        return new Date(b.date_of_birth) - new Date(a.date_of_birth);
      }
      if (sortBy === 'age_desc') {
        // Older first (birthdate earliest)
        return new Date(a.date_of_birth) - new Date(b.date_of_birth);
      }
      if (sortBy === 'blood_group') {
        return (a.blood_group || 'ZZ').localeCompare(b.blood_group || 'ZZ');
      }
      if (sortBy === 'name_asc') {
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
      }
      return 0; // default order
    });
  const coverage = data.metrics?.coverage ?? 0;
  const villages = Object.values(
    people.reduce((a, m) => {
      const k = m.village_name || 'Village';
      a[k] ??= { name: k, members: 0 };
      a[k].members++;
      return a;
    }, {})
  );

  // Filtered camps for Block Manager / Village Head
  const shownCamps = camps.filter(c => {
    if (campSearch) {
      const q = campSearch.toLowerCase();
      const match =
        (c.title || '').toLowerCase().includes(q) ||
        (c.campaign_type || '').toLowerCase().includes(q) ||
        (c.village_name || '').toLowerCase().includes(q) ||
        (c.venue || '').toLowerCase().includes(q) ||
        (c.hospital_name || '').toLowerCase().includes(q) ||
        (c.assigned_doctor_name || '').toLowerCase().includes(q) ||
        (c.assigned_doctor_email || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    if (campHospFilter !== 'all') {
      if ((c.hospital_name || '').toLowerCase() !== campHospFilter.toLowerCase()) {
        return false;
      }
    }
    return true;
  });

  const title =
    section === 'camps'
      ? 'Camps & visits'
      : user.role === 'manager'
      ? 'Village Health Camps & Outreach Coordination'
      : section === 'members'
      ? 'Family members'
      : 'Good morning';

  const csv = () => {
    let rows;
    if (user.role === 'manager') {
      rows = [
        ['Campaign Title', 'Campaign Type', 'Date', 'Timing', 'Village', 'Venue', 'Organizing Hospital', 'Attending Doctor', 'Medical Staff', 'Supplies & Equipment'],
        ...camps.map(c => [
          c.title,
          c.campaign_type,
          String(c.camp_date).slice(0, 10),
          c.timing,
          c.village_name,
          c.venue,
          c.hospital_name,
          c.assigned_doctor_name,
          c.required_staff,
          c.required_supplies
        ])
      ];
    } else {
      rows = [
        ['Name', 'Household', 'Village', 'Date of birth'],
        ...people.map(m => [
          `${m.first_name} ${m.last_name}`,
          m.household_code,
          m.village_name,
          m.date_of_birth
        ])
      ];
    }
    const blob = new Blob(
      [rows.map(r => r.map(x => `"${String(x ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')],
      { type: 'text/csv' }
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = user.role === 'manager' ? 'health-camps-schedule.csv' : 'village-health-report.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      {/* Toast alert */}
      {successMsg && (
        <div className="mb-4 flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-medium text-emerald-800 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <Check size={18} className="text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-600 hover:text-emerald-800">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-health-600">
            {user.role === 'user'
              ? 'Your household'
              : user.role === 'doctor'
              ? 'Village care'
              : user.role === 'hospital'
              ? 'Hospital Administration & Clinical Capacity'
              : 'Block Manager / Village Head Administration'}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-800 md:text-3xl">
            {user.role === 'manager' && section !== 'camps' ? 'Village Health Camps & Outreach Coordination' : title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user.role === 'manager'
              ? 'Complete schedule of village outreach camps, organizing hospitals, attending doctors & medical supplies'
              : 'Vaccination progress and local health activity'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.role === 'user' && (
            <button
              onClick={() => setShowMemberModal(true)}
              className="flex min-h-10 items-center gap-2 rounded-xl bg-health-600 px-3.5 text-sm font-semibold text-white shadow transition hover:bg-health-700"
            >
              <UserPlus size={16} /> Add Family Member
            </button>
          )}
          {user.role === 'manager' && (
            <button
              onClick={() => setShowLaunchModal(true)}
              className="flex min-h-10 items-center gap-2 rounded-xl bg-health-600 px-3.5 text-sm font-semibold text-white shadow transition hover:bg-health-700"
            >
              <CalendarPlus size={16} /> Schedule New Camp
            </button>
          )}
          {['manager', 'hospital'].includes(user.role) && (
            <button onClick={csv} className="flex min-h-10 items-center gap-2 rounded-xl border bg-white px-3 text-sm font-medium">
              <Download size={16} /> Export CSV
            </button>
          )}
          <button onClick={() => window.print()} className="flex min-h-10 items-center gap-2 rounded-xl border bg-white px-3 text-sm font-medium">
            <Printer size={16} /> Print
          </button>
        </div>
      </div>

      {/* HOSPITAL PROFILE & BED CAPACITY BANNER */}
      {user.role === 'hospital' && (
        <article className="card mb-6 p-6 border-l-4 border-l-health-600 bg-gradient-to-r from-health-50/40 via-white to-emerald-50/30 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <Hospital size={14} /> {data?.hospital?.hospital_type || 'District Hospital'}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-600">
                  Reg No: {data?.hospital?.license_no || 'MAH-NDB-HOSP-2024-001'}
                </span>
              </div>
              <h2 className="text-2xl font-black text-slate-800">
                {data?.hospital?.name || user.name}
              </h2>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-slate-400 shrink-0" />
                  <span>{data?.hospital?.address || 'Civil Hospital Road, Station Area, Nandurbar - 425412'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <PhoneCall size={14} className="text-emerald-600 shrink-0" />
                  <span>Phone: <strong>{data?.hospital?.phone || '+91 2564 222100'}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <HeartPulse size={14} className="text-rose-500 shrink-0" />
                  <span>Emergency Helpline: <strong>{data?.hospital?.emergency_helpline || '108'}</strong></span>
                </div>
              </div>
            </div>

            {/* Bed Capacity Stats Pill */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-xs min-w-24">
                <div className="text-[11px] font-medium text-slate-400">Total Beds</div>
                <div className="text-lg font-bold text-slate-800">{data?.hospital?.total_beds || 150}</div>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3 text-center shadow-xs min-w-24">
                <div className="text-[11px] font-semibold text-emerald-700">Available</div>
                <div className="text-lg font-black text-emerald-700">{data?.hospital?.available_beds ?? 42}</div>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-blue-50/80 p-3 text-center shadow-xs min-w-24">
                <div className="text-[11px] font-semibold text-blue-700">ICU Beds</div>
                <div className="text-lg font-bold text-blue-800">{data?.hospital?.icu_beds || 12}</div>
              </div>
              <button
                type="button"
                onClick={() => setShowBedModal(true)}
                className="flex h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition"
              >
                <BedDouble size={16} className="text-health-600" /> Update Beds
              </button>
              <button
                type="button"
                onClick={() => setShowLaunchModal(true)}
                className="flex h-11 items-center gap-1.5 rounded-xl bg-health-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-health-700 transition"
              >
                <CalendarPlus size={16} /> Start Campaign
              </button>
            </div>
          </div>
        </article>
      )}

      {/* SECTION VIEW ROUTING */}
      {section === 'camps' ? (
        <div className="space-y-6">
          <CampCalendar
            camps={camps}
            appointments={appointments}
            registrations={registrations}
            user={user}
            onJoinCamp={openJoinModalForCamp}
            onScheduleCamp={() => setShowLaunchModal(true)}
          />
        </div>
      ) : user.role === 'manager' ? (
        /* DEDICATED BLOCK MANAGER / VILLAGE HEAD CAMPS VIEW */
        <div className="space-y-6">
          {/* Top Metric Cards - Purely Camps & Outreach Coordination */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Scheduled Camps"
              value={camps.length}
              sub="Outreach drives in jurisdiction"
              index={0}
            />
            <MetricCard
              title="Organizing Hospitals"
              value={new Set(camps.map(c => c.hospital_name || 'Hospital')).size}
              sub="Hospitals conducting camps"
              index={1}
            />
            <MetricCard
              title="Duty Doctors Assigned"
              value={camps.filter(c => c.assigned_doctor_name || c.assigned_doctor_id).length}
              sub="Medical officers deployed"
              index={2}
            />
            <MetricCard
              title="Target Patient Capacity"
              value={camps.reduce((sum, c) => sum + (Number(c.target_doses) || 0), 0)}
              sub="Estimated community coverage"
              index={3}
            />
          </div>

          {/* Search, Filter & Action Bar */}
          <div className="card p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative min-w-[260px] flex-1">
                  <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={campSearch}
                    onChange={e => setCampSearch(e.target.value)}
                    placeholder="Search camps by title, village, hospital or doctor..."
                    className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-health-500 focus:ring-1 focus:ring-health-500"
                  />
                </div>

                <select
                  value={campHospFilter}
                  onChange={e => setCampHospFilter(e.target.value)}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-health-500"
                >
                  <option value="all">All Hospitals ({camps.length})</option>
                  {Array.from(new Set(camps.map(c => c.hospital_name).filter(Boolean))).map(hName => (
                    <option key={hName} value={hName}>
                      {hName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowLaunchModal(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-health-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-health-700 transition"
                >
                  <CalendarPlus size={15} /> Schedule New Camp
                </button>
                <button
                  type="button"
                  onClick={() => nav(`/${user.role}/camps`)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                >
                  <CalendarIcon size={15} /> Calendar View
                </button>
              </div>
            </div>
          </div>

          {/* Health Camps Detailed List */}
          <div className="space-y-4">
            {shownCamps.length > 0 ? (
              shownCamps.map(c => (
                <article
                  key={c.id}
                  className="card p-6 border-l-4 border-l-health-600 shadow-sm transition hover:shadow-md bg-white"
                >
                  {/* Card Header: Title, Status, Date & Timing */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                          <Target size={13} className="text-emerald-600" />
                          {c.campaign_type || 'Outreach Health Camp'}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 capitalize">
                          Status: {c.status || 'Scheduled'}
                        </span>
                      </div>
                      <h3 className="mt-2 text-xl font-extrabold text-slate-800">
                        {c.title || `${c.village_name || 'Village'} Outreach Camp`}
                      </h3>
                    </div>

                    <div className="flex flex-col sm:items-end">
                      <div className="inline-flex items-center gap-1.5 rounded-xl bg-health-50 px-3.5 py-1.5 text-sm font-black text-health-800 border border-health-200">
                        <CalendarIcon size={16} className="text-health-600" />
                        {String(c.camp_date).slice(0, 10)}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock size={13} className="text-slate-400" />
                        {c.timing || '09:00 AM - 04:00 PM'}
                      </div>
                    </div>
                  </div>

                  {/* 3 Detail Columns: Hospital Scheduling, What's Inside & Supplies, Attending Doctors & Staff */}
                  <div className="mt-5 grid gap-4 lg:grid-cols-3">
                    {/* 1. Which Hospital is Scheduling */}
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
                      <div className="flex items-center gap-2 font-bold text-emerald-900 border-b border-emerald-100/80 pb-2">
                        <Hospital size={16} className="text-emerald-700" />
                        <span>Organizing Hospital</span>
                      </div>
                      <div className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                        <div className="text-sm font-bold text-slate-900">
                          {c.hospital_name || 'Nandurbar District Civil Hospital'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.hospital_type || 'District Hospital'} • Lic: <span className="font-mono">{c.hospital_license_no || 'MAH-NDB-HOSP-2024-001'}</span>
                        </div>
                        <div className="flex items-start gap-1.5 text-slate-600 pt-1">
                          <MapPin size={13} className="text-slate-400 shrink-0 mt-0.5" />
                          <span>{c.hospital_address || 'Civil Hospital Road, Nandurbar'}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <PhoneCall size={13} className="text-emerald-600 shrink-0" />
                          <span>Phone: <strong>{c.hospital_phone || '+91 2564 222100'}</strong></span>
                        </div>
                        {c.emergency_helpline && (
                          <div className="text-[11px] font-semibold text-rose-600">
                            Emergency Helpline: {c.emergency_helpline}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 2. What will happen inside / Camp Scope & Supplies */}
                    <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
                      <div className="flex items-center gap-2 font-bold text-blue-900 border-b border-blue-100/80 pb-2">
                        <Package size={16} className="text-blue-700" />
                        <span>Camp Scope, Venue & Supplies</span>
                      </div>
                      <div className="mt-2.5 space-y-2 text-xs text-slate-700">
                        <div>
                          <span className="font-semibold text-slate-800">Target Beneficiaries:</span>
                          <div className="text-slate-600 mt-0.5">
                            {c.target_age_group || 'All age groups'}
                            {c.target_doses ? <span className="ml-1.5 font-bold text-emerald-700">• {c.target_doses} Doses Capacity</span> : ''}
                          </div>
                        </div>

                        <div>
                          <span className="font-semibold text-slate-800">Location & Specific Venue:</span>
                          <div className="text-slate-600 mt-0.5 flex items-start gap-1">
                            <MapPin size={13} className="text-slate-400 shrink-0 mt-0.5" />
                            <span>
                              <strong>{c.village_name || 'Village'}</strong> {c.block_name ? `(${c.block_name} Block)` : ''}
                              {c.venue ? ` — ${c.venue}` : ''}
                            </span>
                          </div>
                        </div>

                        {c.required_supplies && (
                          <div>
                            <span className="font-semibold text-slate-800">Supplies & Equipment:</span>
                            <div className="mt-0.5 text-[11px] text-blue-950 bg-white/70 rounded-lg p-2 border border-blue-100/60">
                              {c.required_supplies}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 3. Which Doctors will attend & Medical Staff */}
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                      <div className="flex items-center gap-2 font-bold text-amber-950 border-b border-amber-200/80 pb-2">
                        <Stethoscope size={16} className="text-amber-700" />
                        <span>Attending Doctors & Staff</span>
                      </div>
                      <div className="mt-2.5 space-y-2 text-xs text-slate-700">
                        <div>
                          <span className="font-semibold text-slate-800">Attending Duty Doctor:</span>
                          <div className="mt-1 flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-200 text-amber-950 font-black text-xs">
                              🩺
                            </div>
                            <div>
                              <div className="font-bold text-sm text-slate-900">
                                {c.assigned_doctor_name || 'Dr Aarav Patil (Duty Medical Officer)'}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                {c.assigned_doctor_email || 'doctor1@villagehealth.in'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {c.required_staff && (
                          <div>
                            <span className="font-semibold text-slate-800">Medical Staff Deployed:</span>
                            <div className="mt-0.5 text-[11px] text-slate-800 bg-white/70 rounded-lg p-2 border border-amber-200/60">
                              {c.required_staff}
                            </div>
                          </div>
                        )}

                        <div className="pt-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 size={13} className="text-emerald-600" />
                          <span>Affiliated & Coordinated with {c.hospital_name || 'Hospital'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Bar */}
                  <div className="mt-4 flex flex-wrap items-center justify-between border-t pt-3 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-700">Jurisdiction:</span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700 font-medium">
                        {c.village_name} Village
                      </span>
                      {c.block_name && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700 font-medium">
                          {c.block_name} Block
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => nav(`/${user.role}/camps`)}
                      className="flex items-center gap-1 text-xs font-bold text-health-700 hover:text-health-800 transition"
                    >
                      <CalendarIcon size={13} /> View on Schedule Calendar &rarr;
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="card p-12 text-center text-slate-500">
                <CalendarIcon size={36} className="mx-auto mb-2 opacity-40 text-slate-400" />
                <h4 className="font-bold text-slate-700">No Camps Found</h4>
                <p className="mt-1 text-xs text-slate-400">
                  No outreach camps matching your search filters. Click "Schedule New Camp" to create a campaign.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Top Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="People in view"
              value={data.metrics?.members || people.length}
              sub={user.role === 'user' ? 'Registered family members' : 'Residents in your care'}
              index={0}
            />
            <MetricCard
              title="Vaccination coverage"
              value={`${coverage}%`}
              sub="At least one recorded dose"
              index={1}
            />
            <MetricCard
              title="Due / overdue"
              value={Math.max(0, people.length - (data.metrics?.vaccinated || 0))}
              sub="Follow up recommended"
              index={2}
            />
            <MetricCard
              title="Upcoming camps"
              value={camps.length}
              sub="Scheduled in your area"
              index={3}
            />
          </div>

          {/* Charts & Camps Section */}
          <div className="mt-6 grid gap-5 xl:grid-cols-5">
            <article className="card p-5 xl:col-span-3">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-bold">Residents by village</h2>
                  <p className="text-xs text-slate-500">Members in your current view</p>
                </div>
              </div>
              <div className="h-64">
                {villages.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={villages}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="members" fill="#119984" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="grid h-full place-items-center text-sm text-slate-400">
                    No residents yet
                  </div>
                )}
              </div>
            </article>

            <article className="card p-5 xl:col-span-2 flex flex-col justify-between">
              <div>
                <h2 className="font-bold">Appointments</h2>
                <p className="mb-4 text-xs text-slate-500">Latest scheduled visits</p>
                {appointments.length ? (
                  <div className="space-y-3">
                    {appointments.slice(0, 4).map(a => (
                      <div key={a.id} className="flex justify-between rounded-xl bg-slate-50 p-3 text-sm">
                        <div>
                          <div className="font-semibold">{a.first_name} {a.last_name}</div>
                          <div className="text-xs text-slate-500">{a.vaccine_name}</div>
                        </div>
                        <span className="text-xs text-slate-500">{String(a.appointment_date).slice(0, 10)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-health-50 p-4 text-sm text-health-700">
                    No appointments on the calendar
                  </div>
                )}
              </div>

              {/* UPCOMING CAMPS & JOIN CAMPAIGN BUTTON */}
              <div className="mt-5 border-t pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold text-slate-800">Upcoming camps</h3>
                  <button
                    type="button"
                    onClick={() => nav(`/${user.role}/camps`)}
                    className="flex items-center gap-1 text-xs font-semibold text-health-700 hover:text-health-800"
                  >
                    Calendar &rarr;
                  </button>
                </div>

                {camps.slice(0, 3).map(c => {
                  const campRegs = registrations.filter(r => r.camp_id === c.id);
                  const isAssignedDoctor = user.role === 'doctor' && (
                    (c.assigned_doctor_id && Number(c.assigned_doctor_id) === Number(user.id)) ||
                    (c.assigned_doctor_name && user.name && c.assigned_doctor_name.toLowerCase().includes(user.name.toLowerCase())) ||
                    (user.name && c.assigned_doctor_name && user.name.toLowerCase().includes(c.assigned_doctor_name.toLowerCase())) ||
                    (c.required_staff && user.name && c.required_staff.toLowerCase().includes(user.name.toLowerCase()))
                  );
                  return (
                    <div
                      key={c.id}
                      className={`mb-2.5 rounded-lg p-3 text-sm border ${
                        isAssignedDoctor
                          ? 'border-amber-300 bg-amber-50/70 shadow-xs'
                          : 'border-slate-100 bg-slate-50/90'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-800">{c.title || c.village_name}</span>
                            {isAssignedDoctor && (
                              <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-black text-slate-900 uppercase">Duty</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">{c.village_name}</div>
                        </div>
                        <span className="text-xs font-semibold text-health-700">{String(c.camp_date).slice(0, 10)}</span>
                      </div>
                      {isAssignedDoctor && (
                        <div className="mt-2 flex items-center gap-1.5 rounded-md bg-amber-100/90 px-2 py-1 text-xs font-bold text-amber-950 border border-amber-300">
                          <span>⭐ You are Going — Duty Assigned</span>
                        </div>
                      )}
                      {campRegs.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-200/60 pt-2">
                          {campRegs.map(r => (
                            <span key={r.id} className="inline-flex items-center gap-1 rounded bg-emerald-100/90 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                              <CheckCircle2 size={12} className="text-emerald-600" /> Joined: {r.member_name} ({r.age}y)
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {!camps.length && (
                  <p className="text-sm text-slate-400">No camps scheduled currently</p>
                )}

                {/* JOIN CAMPAIGN BUTTON (Specifically for patient/family role) */}
                {user.role === 'user' && camps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCampModal(true)}
                    className="mt-3.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-health-600 font-semibold text-white shadow transition hover:bg-health-700"
                  >
                    <CalendarPlus size={17} /> Join Campaign
                  </button>
                )}

                {/* START CAMPAIGN BUTTON (For Hospital Authority and Manager) */}
                {['hospital', 'manager'].includes(user.role) && (
                  <button
                    type="button"
                    onClick={() => setShowLaunchModal(true)}
                    className="mt-3.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 font-semibold text-white shadow transition hover:bg-emerald-700"
                  >
                    <CalendarPlus size={17} /> {user.role === 'hospital' ? 'Start New Campaign' : 'Schedule New Camp'}
                  </button>
                )}

                {/* VIEW FULL CALENDAR BUTTON */}
                <button
                  type="button"
                  onClick={() => nav(`/${user.role}/camps`)}
                  className="mt-2.5 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <CalendarIcon size={14} /> View Events & Camps Calendar
                </button>
              </div>
            </article>
          </div>
        </>
      )}

      {/* ============================================================== */}
      {/* JOINED CAMPAIGNS CARD (For Citizen / Family Members) */}
      {/* ============================================================== */}
      {user.role === 'user' && (
        <article className="card mt-6 p-5 border-l-4 border-l-emerald-500 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
                <ClipboardCheck size={20} />
              </div>
              <div>
                <h2 className="font-bold text-slate-800">My Joined Campaigns</h2>
                <p className="text-xs text-slate-500">
                  Confirmed registrations for upcoming health & vaccination camps
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                {registrations.length} {registrations.length === 1 ? 'Registration' : 'Registrations'}
              </span>
              <button
                type="button"
                onClick={() => setShowCampModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-health-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-health-700"
              >
                <CalendarPlus size={14} /> Join Campaign
              </button>
            </div>
          </div>

          {registrations.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="border-b text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="py-2.5">Registered Member</th>
                    <th>Age / Gender</th>
                    <th>Contact Phone</th>
                    <th>Campaign Name</th>
                    <th>Camp Date</th>
                    <th>Location</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 font-semibold text-slate-800">{r.member_name}</td>
                      <td className="text-slate-600">{r.age} yrs • <span className="capitalize">{r.gender}</span></td>
                      <td className="text-slate-600 font-mono text-xs">{r.phone}</td>
                      <td className="font-medium text-health-700">{r.camp_title || 'Outreach Camp'}</td>
                      <td className="text-slate-600">{String(r.camp_date).slice(0, 10)}</td>
                      <td className="text-slate-600">{r.village_name || 'Village'}</td>
                      <td>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 size={12} className="text-emerald-600" /> Confirmed
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-sm text-slate-500">
              Aapne abhi tak kisi campaign me register nahi kiya hai.
              <br />
              Upar <strong className="text-health-700">"Join Campaign"</strong> button par click karke free vaccination camp ke liye register karein.
            </div>
          )}
        </article>
      )}

      {/* FAMILY MEMBERS / RESIDENTS TABLE (Hidden when specifically viewing Camps & Visits calendar or for Block Manager) */}
      {section !== 'camps' && user.role !== 'manager' && (
        <article className="card mt-6 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-800">
                {user.role === 'user' ? 'Family Members & Vaccination Records' : 'Member Directory'}
              </h2>
              <p className="text-xs text-slate-500">{people.length} members in this view</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search by name, household..."
                  className="h-10 rounded-xl border pl-9 pr-3 text-sm outline-none focus:border-health-500"
                />
              </div>

              {user.role === 'user' && (
                <button
                  onClick={() => setShowMemberModal(true)}
                  className="flex h-10 items-center gap-1.5 rounded-xl bg-health-600 px-3.5 text-sm font-semibold text-white shadow hover:bg-health-700"
                >
                  <UserPlus size={16} /> Add Family Member
                </button>
              )}

              {user.role === 'user' && (
                <button onClick={() => window.print()} className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Print cards
                </button>
              )}
            </div>
          </div>

          {/* SORT & FILTER BAR (Sort by Age, Blood Group, Name & Filters) */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {/* SORT BY DROPDOWN */}
              <div className="flex items-center gap-1.5">
                <span className="flex items-center gap-1 font-bold text-slate-700">
                  <ArrowUpDown size={14} className="text-health-600" /> Sort By:
                </span>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 font-semibold text-slate-700 outline-none focus:border-health-500 shadow-xs cursor-pointer"
                >
                  <option value="default">Default Order</option>
                  <option value="age_asc">Age: Low to High (Children First)</option>
                  <option value="age_desc">Age: High to Low (Elders First)</option>
                  <option value="blood_group">Blood Group (A to Z)</option>
                  <option value="name_asc">Name (A to Z)</option>
                </select>
              </div>

              {/* FILTER BY BLOOD GROUP */}
              <div className="flex items-center gap-1.5">
                <span className="flex items-center gap-1 font-bold text-slate-700">
                  <Droplet size={14} className="text-rose-500" /> Blood Group:
                </span>
                <select
                  value={filterBlood}
                  onChange={e => setFilterBlood(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 font-semibold text-slate-700 outline-none focus:border-health-500 shadow-xs cursor-pointer"
                >
                  <option value="all">All Blood Groups ({people.length})</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => {
                    const cnt = people.filter(m => (m.blood_group || '').toUpperCase() === bg).length;
                    return (
                      <option key={bg} value={bg}>
                        {bg} ({cnt})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* FILTER BY AGE GROUP */}
              <div className="flex items-center gap-1.5">
                <span className="flex items-center gap-1 font-bold text-slate-700">
                  <User size={14} className="text-blue-500" /> Age Group:
                </span>
                <select
                  value={filterAgeGroup}
                  onChange={e => setFilterAgeGroup(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 font-semibold text-slate-700 outline-none focus:border-health-500 shadow-xs cursor-pointer"
                >
                  <option value="all">All Ages</option>
                  <option value="0-5">Infants & Toddlers (0-5 yrs)</option>
                  <option value="6-18">Children & Teens (6-18 yrs)</option>
                  <option value="19-59">Adults (19-59 yrs)</option>
                  <option value="60+">Senior Citizens (60+ yrs)</option>
                </select>
              </div>

              {/* RESET FILTERS BUTTON */}
              {(filterBlood !== 'all' || filterAgeGroup !== 'all' || sortBy !== 'default' || query) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterBlood('all');
                    setFilterAgeGroup('all');
                    setSortBy('default');
                    setQuery('');
                  }}
                  className="h-8 rounded-lg bg-slate-200/90 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-300 transition"
                >
                  Reset Filters
                </button>
              )}
            </div>

            {/* Showing Count */}
            <div className="text-xs font-semibold text-slate-500">
              Showing <span className="font-bold text-health-700">{shown.length}</span> of {people.length} members
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="py-3">Member</th>
                  <th>Relationship</th>
                  <th>Gender</th>
                  <th>Age & Date of Birth</th>
                  <th>Blood Group</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {shown.slice(0, 100).map(m => (
                  <tr key={m.id} className="border-b last:border-0 hover:bg-slate-50/50 transition">
                    <td className="py-3 font-semibold text-slate-800">
                      {m.first_name} {m.last_name}
                      <div className="text-xs font-normal text-slate-400">
                        {m.household_code} {m.village_name ? `• ${m.village_name}` : ''}
                      </div>
                    </td>
                    <td className="capitalize text-slate-600">{m.relationship}</td>
                    <td className="capitalize text-slate-600">{m.gender}</td>
                    <td className="text-slate-700">
                      <span className="font-bold text-slate-800">{calculateAge(m.date_of_birth)} yrs</span>
                      <div className="text-xs text-slate-400">{m.date_of_birth}</div>
                    </td>
                    <td>
                      {m.blood_group ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-black text-rose-700">
                          <Droplet size={11} className="text-rose-500" /> {m.blood_group}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                    <td>
                      <Status value={m.vaccination_status || 'due'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown.length && (
              <div className="py-10 text-center text-sm text-slate-400">
                <p className="font-medium text-slate-600">No members match the selected Blood Group or Age filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setFilterBlood('all');
                    setFilterAgeGroup('all');
                    setSortBy('default');
                    setQuery('');
                  }}
                  className="mt-2 text-xs font-semibold text-health-700 hover:underline"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        </article>
      )}

      {/* ============================================================== */}
      {/* 1. ADD FAMILY MEMBER MODAL */}
      {/* ============================================================== */}
      {showMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-scale-up">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-health-50 p-2 text-health-600">
                  <UserPlus size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Add Family Member</h2>
                  <p className="text-xs text-slate-500">Record a new member in your household</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            {memberError && (
              <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {memberError}
              </div>
            )}

            <form onSubmit={handleAddMember} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">First Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Ramesh"
                    value={newMember.first_name}
                    onChange={e => setNewMember({ ...newMember, first_name: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500 focus:ring-1 focus:ring-health-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Last Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Patil"
                    value={newMember.last_name}
                    onChange={e => setNewMember({ ...newMember, last_name: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500 focus:ring-1 focus:ring-health-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Relationship</label>
                  <select
                    value={newMember.relationship}
                    onChange={e => setNewMember({ ...newMember, relationship: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                  >
                    <option value="spouse">Spouse</option>
                    <option value="son">Son</option>
                    <option value="daughter">Daughter</option>
                    <option value="parent">Parent</option>
                    <option value="head">Head</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Gender</label>
                  <select
                    value={newMember.gender}
                    onChange={e => setNewMember({ ...newMember, gender: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Date of Birth</label>
                  <input
                    required
                    type="date"
                    value={newMember.date_of_birth}
                    onChange={e => setNewMember({ ...newMember, date_of_birth: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Blood Group</label>
                  <select
                    value={newMember.blood_group}
                    onChange={e => setNewMember({ ...newMember, blood_group: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
              </div>

              {newMember.gender === 'female' && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="pregCheck"
                    checked={newMember.pregnant}
                    onChange={e => setNewMember({ ...newMember, pregnant: e.target.checked })}
                    className="h-4 w-4 rounded text-health-600 focus:ring-health-500"
                  />
                  <label htmlFor="pregCheck" className="text-sm font-medium text-slate-700">
                    Currently Pregnant (eligible for Td/TT schedule)
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={memberSubmitting}
                  className="flex items-center gap-2 rounded-xl bg-health-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-health-700 disabled:opacity-60"
                >
                  {memberSubmitting ? 'Saving...' : 'Save Member to Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. JOIN CAMPAIGN MODAL */}
      {/* ============================================================== */}
      {showCampModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-scale-up">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-health-50 p-2 text-health-600">
                  <CalendarPlus size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Join Health Campaign</h2>
                  <p className="text-xs text-slate-500">Register a family member for upcoming health camps</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCampModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            {campError && (
              <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {campError}
              </div>
            )}

            <form onSubmit={handleJoinCamp} className="space-y-4">
              {/* Campaign Selection */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Select Campaign</label>
                <select
                  required
                  value={campForm.camp_id}
                  onChange={e => setCampForm({ ...campForm, camp_id: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                >
                  {camps.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.title || c.village_name} — ({String(c.camp_date).slice(0, 10)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick Select from existing Family Member */}
              {people.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Quick Pick Family Member (Optional)
                  </label>
                  <select
                    value={campForm.member_id}
                    onChange={e => handleMemberSelectForCamp(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                  >
                    <option value="">-- Choose from household or type below --</option>
                    {people.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.first_name} {m.last_name} ({m.relationship})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Member Name */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Name of Member</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Aarav Patil"
                  value={campForm.member_name}
                  onChange={e => setCampForm({ ...campForm, member_name: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Phone Number</label>
                <input
                  required
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={campForm.phone}
                  onChange={e => setCampForm({ ...campForm, phone: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                />
              </div>

              {/* Age and Gender */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Age (in years)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    max="120"
                    placeholder="e.g. 18"
                    value={campForm.age}
                    onChange={e => setCampForm({ ...campForm, age: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Gender</label>
                  <select
                    value={campForm.gender}
                    onChange={e => setCampForm({ ...campForm, gender: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setShowCampModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={campSubmitting}
                  className="flex items-center gap-2 rounded-xl bg-health-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-health-700 disabled:opacity-60"
                >
                  {campSubmitting ? 'Registering...' : 'Confirm Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. HOSPITAL BED CAPACITY MODAL */}
      {showBedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-scale-up">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="rounded-xl bg-health-50 p-2 text-health-600">
                  <BedDouble size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Update Bed Capacity</h2>
                  <p className="text-xs text-slate-500">Live hospital inpatient & ICU status</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBedModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateBeds} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Total Bed Capacity</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={bedForm.total_beds}
                  onChange={e => setBedForm({ ...bedForm, total_beds: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Available Beds Now</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={bedForm.available_beds}
                  onChange={e => setBedForm({ ...bedForm, available_beds: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">ICU Beds</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={bedForm.icu_beds}
                  onChange={e => setBedForm({ ...bedForm, icu_beds: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Emergency Helpline</label>
                <input
                  required
                  type="text"
                  value={bedForm.emergency_helpline}
                  onChange={e => setBedForm({ ...bedForm, emergency_helpline: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setShowBedModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bedSubmitting}
                  className="flex items-center gap-2 rounded-xl bg-health-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-health-700 disabled:opacity-60"
                >
                  {bedSubmitting ? 'Updating...' : 'Save Capacity to Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. LAUNCH HOSPITAL OUTREACH CAMPAIGN MODAL */}
      {/* ============================================================== */}
      {showLaunchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                  <CalendarPlus size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    {user.role === 'hospital' ? 'Launch Hospital Outreach Campaign' : 'Schedule Health Camp'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Specify campaign focus, required medical staff, cold-chain supplies & target village
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLaunchModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            {launchError && (
              <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 border border-red-200">
                {launchError}
              </div>
            )}

            <form onSubmit={handleLaunchCampaign} className="space-y-4">
              {/* Campaign Title & Presets */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Campaign Title
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Pulse Polio Mega Immunization Drive"
                  value={launchForm.title}
                  onChange={e => setLaunchForm({ ...launchForm, title: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500 focus:ring-1 focus:ring-health-500"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="text-slate-400 font-medium self-center">Presets:</span>
                  {[
                    'Pulse Polio Mega Immunization Drive',
                    'Maternal & Child Health TT Camp',
                    'Routine Child Immunization Drive',
                    'Dengue & Malaria Prevention Camp',
                    'Rural Elderly Health & Blood Screening'
                  ].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setLaunchForm(prev => ({ ...prev, title: preset }))}
                      className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-700 hover:bg-slate-200"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campaign Focus / Purpose */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  What is this Campaign related to? (Campaign Focus / Purpose)
                </label>
                <select
                  value={launchForm.campaign_type}
                  onChange={e => setLaunchForm({ ...launchForm, campaign_type: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                >
                  <option value="Polio Pulse Immunization Drive">Polio Pulse Immunization Drive (0-5 yrs)</option>
                  <option value="Maternal & Child Health & Tetanus (TT)">Maternal & Child Health & Tetanus (TT)</option>
                  <option value="Routine Child Immunization (BCG, Pentavalent, HepB, OPV)">Routine Child Immunization (BCG, Pentavalent, HepB, OPV)</option>
                  <option value="Measles & Rubella (MR) Elimination Drive">Measles & Rubella (MR) Elimination Drive</option>
                  <option value="Dengue, Malaria & Seasonal Disease Prevention">Dengue, Malaria & Seasonal Disease Prevention</option>
                  <option value="General Village Health & Blood Checkup">General Village Health & Blood Checkup</option>
                  <option value="Child Nutrition & Vitamin-A Supplementation">Child Nutrition & Vitamin-A Supplementation</option>
                  <option value="COVID-19 & Flu Booster Drive">COVID-19 & Flu Booster Drive</option>
                  <option value="Elderly Care & Chronic Disease Camp">Elderly Care & Chronic Disease Camp</option>
                </select>
              </div>

              {/* Village & Specific Venue */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Target Village
                  </label>
                  <select
                    value={launchForm.village_id}
                    onChange={e => setLaunchForm({ ...launchForm, village_id: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                  >
                    {(data?.villages || []).map(v => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.block_name ? `${v.block_name} Block` : 'Village'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Specific Venue / Spot
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Gram Panchayat Hall / Sub-Center"
                    value={launchForm.venue}
                    onChange={e => setLaunchForm({ ...launchForm, venue: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                  />
                </div>
              </div>

              {/* Date & Timing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Camp Date
                  </label>
                  <input
                    required
                    type="date"
                    value={launchForm.camp_date}
                    onChange={e => setLaunchForm({ ...launchForm, camp_date: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Camp Timing
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="09:00 AM - 04:00 PM"
                    value={launchForm.timing}
                    onChange={e => setLaunchForm({ ...launchForm, timing: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                  />
                </div>
              </div>

              {/* Target Age Group & Dose Capacity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Target Beneficiaries / Age Group
                  </label>
                  <select
                    value={launchForm.target_age_group}
                    onChange={e => setLaunchForm({ ...launchForm, target_age_group: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                  >
                    <option value="Infants & Children (0-5 Years)">Infants & Children (0-5 Years)</option>
                    <option value="Children & Adolescents (5-16 Years)">Children & Adolescents (5-16 Years)</option>
                    <option value="Pregnant Women & Lactating Mothers">Pregnant Women & Lactating Mothers</option>
                    <option value="Senior Citizens (60+ Years)">Senior Citizens (60+ Years)</option>
                    <option value="All Age Groups / Whole Community">All Age Groups / Whole Community</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Target Dose / Patient Capacity
                  </label>
                  <input
                    required
                    type="number"
                    min="10"
                    max="5000"
                    value={launchForm.target_doses}
                    onChange={e => setLaunchForm({ ...launchForm, target_doses: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                  />
                </div>
              </div>

              {/* Required Medical Staff */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  What Medical Staff is Needed? (Doctors, ANMs, Nurses, ASHA)
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. 2 Doctors, 3 ANMs/Nurses, 4 ASHA Workers"
                  value={launchForm.required_staff}
                  onChange={e => setLaunchForm({ ...launchForm, required_staff: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-health-500"
                />
                <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="text-slate-400 font-medium self-center">Staff presets:</span>
                  {[
                    '2 Medical Officers, 3 ANMs/Nurses, 4 ASHA Workers',
                    '1 Duty Doctor, 2 Staff Nurses, 2 Community Volunteers',
                    '2 Pediatric Specialists, 4 Vaccinators, 2 Field Workers'
                  ].map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setLaunchForm(prev => ({ ...prev, required_staff: p }))}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600 hover:bg-slate-200"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Required Supplies & Equipment */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  What Supplies & Equipment are Needed? (Cold Chain, Syringes, Meds)
                </label>
                <textarea
                  rows="2"
                  required
                  placeholder="e.g. Vaccine cold-chain carrier with ice packs, 0.5ml auto-disable syringes, paracetamol syrups, BP apparatus, first aid kit"
                  value={launchForm.required_supplies}
                  onChange={e => setLaunchForm({ ...launchForm, required_supplies: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-sm outline-none focus:border-health-500"
                />
                <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="text-slate-400 font-medium self-center">Supplies presets:</span>
                  {[
                    'Vaccine cold box with ice packs, 0.5ml AD syringes, cotton swabs, BP monitor, Paracetamol syrup',
                    'Rapid diagnostic test kits, Mosquito repellent lotions, Paracetamol tablets, ORS packets',
                    'Tetanus Toxoid vials, Syringes, Iron-Folic acid tablets, Maternal record registers'
                  ].map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setLaunchForm(prev => ({ ...prev, required_supplies: p }))}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600 hover:bg-slate-200"
                    >
                      {p.slice(0, 45)}...
                    </button>
                  ))}
                </div>
              </div>

              {/* Assign Duty Doctor (Affiliated with Hospital) */}
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Assign Duty Doctor (Affiliated Hospital Doctor)
                </label>
                <select
                  value={launchForm.assigned_doctor_id}
                  onChange={e => {
                    const docId = e.target.value;
                    const doc = (data?.doctors || []).find(d => String(d.id) === String(docId));
                    setLaunchForm(prev => ({
                      ...prev,
                      assigned_doctor_id: docId,
                      assigned_doctor_name: doc ? doc.name : ''
                    }));
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-health-500"
                >
                  <option value="">-- Select an Affiliated Doctor for this Camp --</option>
                  {(data?.doctors || []).map(d => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.email}) {d.hospital_id ? '• Affiliated Doctor' : ''}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  The selected doctor will see <strong>"⭐ You are Going"</strong> highlighted on their schedule calendar for this campaign date.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setShowLaunchModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={launchSubmitting}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700 disabled:opacity-60"
                >
                  {launchSubmitting ? 'Launching...' : '🚀 Launch Campaign & Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

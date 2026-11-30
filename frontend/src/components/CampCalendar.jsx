import { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  MapPin,
  Clock,
  User,
  Stethoscope,
  Syringe,
  CheckCircle2,
  CalendarPlus,
  Filter,
  Sparkles,
  Info,
  Hospital,
  Users,
  Package,
  Target
} from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CampCalendar({
  camps = [],
  appointments = [],
  registrations = [],
  user = {},
  onJoinCamp = () => {},
  onScheduleCamp = () => {}
}) {
  // Calendar state: start at current date or the date of first upcoming camp
  const today = useMemo(() => new Date(), []);
  const [currentYear, setCurrentYear] = useState(() => today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => today.getMonth()); // 0-11
  const [selectedDateStr, setSelectedDateStr] = useState(() => {
    // format as YYYY-MM-DD
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [filterType, setFilterType] = useState('all'); // 'all', 'camps', 'visits', 'registered'

  // Normalize date helper
  const formatDateKey = (d) => {
    if (!d) return '';
    if (typeof d === 'string') return d.slice(0, 10);
    const dt = new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Map events by date YYYY-MM-DD
  const eventsByDate = useMemo(() => {
    const map = {};

    // Helper to push to map
    const addEvent = (dateKey, event) => {
      if (!dateKey) return;
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(event);
    };

    // 1. Camps
    camps.forEach(c => {
      const dKey = formatDateKey(c.camp_date);
      const isReg = registrations.some(r => r.camp_id === c.id);
      const isAssignedDoctor = user.role === 'doctor' && (
        (c.assigned_doctor_id && Number(c.assigned_doctor_id) === Number(user.id)) ||
        (c.assigned_doctor_name && user.name && c.assigned_doctor_name.toLowerCase().includes(user.name.toLowerCase())) ||
        (user.name && c.assigned_doctor_name && user.name.toLowerCase().includes(c.assigned_doctor_name.toLowerCase())) ||
        (c.required_staff && user.name && c.required_staff.toLowerCase().includes(user.name.toLowerCase()))
      );

      addEvent(dKey, {
        id: `camp-${c.id}`,
        type: 'camp',
        title: c.title || `${c.village_name || 'Village'} Outreach Camp`,
        date: dKey,
        time: c.timing || '09:00 AM - 04:00 PM',
        location: `${c.village_name || 'Village'}${c.block_name ? `, ${c.block_name} Block` : ''}`,
        venue: c.venue,
        campaignType: c.campaign_type || 'Immunization & Health Outreach',
        targetDoses: c.target_doses,
        targetAgeGroup: c.target_age_group,
        requiredStaff: c.required_staff,
        requiredSupplies: c.required_supplies,
        hospitalName: c.hospital_name,
        assignedDoctorId: c.assigned_doctor_id,
        assignedDoctorName: c.assigned_doctor_name,
        isAssignedDoctor: isAssignedDoctor,
        status: c.status || 'scheduled',
        raw: c,
        isRegistered: isReg,
        color: isAssignedDoctor ? 'amber' : 'emerald'
      });
    });

    // 2. Appointments / Visits
    appointments.forEach(a => {
      const dKey = formatDateKey(a.appointment_date);
      addEvent(dKey, {
        id: `appt-${a.id}`,
        type: 'visit',
        title: `${a.first_name} ${a.last_name} — ${a.vaccine_name || 'Vaccination Visit'}`,
        patientName: `${a.first_name} ${a.last_name}`,
        vaccineName: a.vaccine_name,
        doctorName: a.doctor_name || 'Duty Medical Officer',
        date: dKey,
        time: '10:00 AM - 01:00 PM',
        location: a.village_name || 'PHC Health Center',
        status: a.status || 'booked',
        notes: a.notes,
        raw: a,
        color: 'blue'
      });
    });

    return map;
  }, [camps, appointments, registrations, user]);

  // Calendar cells calculation for currentMonth and currentYear
  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // 0 for Sun
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const cells = [];

    // Leading days from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      cells.push({
        dayNum,
        dateStr,
        isCurrentMonth: false,
        events: eventsByDate[dateStr] || []
      });
    }

    // Days in current month
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dayNum: d,
        dateStr,
        isCurrentMonth: true,
        events: eventsByDate[dateStr] || []
      });
    }

    // Trailing days from next month to fill grid (42 cells = 6 rows)
    const remaining = 42 - cells.length;
    for (let n = 1; n <= remaining; n++) {
      const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
      cells.push({
        dayNum: n,
        dateStr,
        isCurrentMonth: false,
        events: eventsByDate[dateStr] || []
      });
    }

    return cells;
  }, [currentYear, currentMonth, eventsByDate]);

  // Navigation handlers
  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else {
      setCurrentMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else {
      setCurrentMonth(m => m + 1);
    }
  };

  const jumpToToday = () => {
    const t = new Date();
    setCurrentYear(t.getFullYear());
    setCurrentMonth(t.getMonth());
    const y = t.getFullYear();
    const m = String(t.getMonth() + 1).padStart(2, '0');
    const d = String(t.getDate()).padStart(2, '0');
    setSelectedDateStr(`${y}-${m}-${d}`);
  };

  // Selected date events
  const selectedDayEvents = useMemo(() => {
    const rawList = eventsByDate[selectedDateStr] || [];
    if (filterType === 'camps') return rawList.filter(e => e.type === 'camp');
    if (filterType === 'visits') return rawList.filter(e => e.type === 'visit');
    if (filterType === 'registered') return rawList.filter(e => e.isRegistered);
    if (filterType === 'assigned') return rawList.filter(e => e.isAssignedDoctor);
    return rawList;
  }, [eventsByDate, selectedDateStr, filterType]);

  // All upcoming events sorted for the upcoming list
  const allUpcomingEvents = useMemo(() => {
    const todayStr = formatDateKey(today);
    const list = [];
    Object.keys(eventsByDate).forEach(dKey => {
      eventsByDate[dKey].forEach(ev => {
        if (filterType === 'camps' && ev.type !== 'camp') return;
        if (filterType === 'visits' && ev.type !== 'visit') return;
        if (filterType === 'registered' && !ev.isRegistered) return;
        if (filterType === 'assigned' && !ev.isAssignedDoctor) return;
        list.push(ev);
      });
    });
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [eventsByDate, today, filterType]);

  const doctorAssignedCount = useMemo(() => {
    let count = 0;
    Object.values(eventsByDate).forEach(arr => {
      arr.forEach(e => {
        if (e.isAssignedDoctor) count++;
      });
    });
    return count;
  }, [eventsByDate]);

  const selectedDateFormatted = useMemo(() => {
    if (!selectedDateStr) return '';
    try {
      const [y, m, d] = selectedDateStr.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return selectedDateStr;
    }
  }, [selectedDateStr]);

  const todayStr = formatDateKey(today);

  return (
    <div className="space-y-6">
      {/* Calendar Header with Controls & Filters */}
      <div className="card p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <Sparkles size={14} /> Health Outreach & Visit Schedule
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-800">
              Camps & Visits Calendar
            </h1>
            <p className="text-xs text-slate-500">
              Track upcoming village health camps, vaccination sessions & medical visits day by day
            </p>
          </div>

          {/* Action buttons (Schedule Camp for Manager/Hospital, Join for citizen) */}
          <div className="flex flex-wrap items-center gap-2">
            {(user.role === 'manager' || user.role === 'hospital') && (
              <button
                type="button"
                onClick={onScheduleCamp}
                className="flex items-center gap-1.5 rounded-xl bg-health-600 px-3.5 py-2 text-sm font-semibold text-white shadow hover:bg-health-700"
              >
                <CalendarPlus size={16} /> {user.role === 'hospital' ? 'Start New Campaign' : 'Schedule New Camp'}
              </button>
            )}
            {user.role === 'user' && (
              <button
                type="button"
                onClick={() => onJoinCamp()}
                className="flex items-center gap-1.5 rounded-xl bg-health-600 px-3.5 py-2 text-sm font-semibold text-white shadow hover:bg-health-700"
              >
                <CalendarPlus size={16} /> Join Campaign
              </button>
            )}
          </div>
        </div>

        {/* Month Selector Bar & Legend */}
        <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-4 md:flex-row md:items-center md:justify-between">
          {/* Month & Year Navigation */}
          <div className="flex items-center gap-2">
            <h2 className="min-w-44 text-lg font-bold text-slate-800">
              {MONTH_NAMES[currentMonth]} {currentYear}
            </h2>
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/80 p-0.5">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous Month"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:shadow-xs"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={jumpToToday}
                className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white hover:shadow-xs rounded-lg"
              >
                Today
              </button>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next Month"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:shadow-xs"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="flex items-center gap-1 font-semibold text-slate-500 mr-1">
              <Filter size={13} /> Filter:
            </span>
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                filterType === 'all'
                  ? 'bg-slate-800 text-white font-bold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Events ({camps.length + appointments.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('camps')}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                filterType === 'camps'
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              🟢 Camps ({camps.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('visits')}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                filterType === 'visits'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
              }`}
            >
              🔵 Visits ({appointments.length})
            </button>
            {registrations.length > 0 && (
              <button
                type="button"
                onClick={() => setFilterType('registered')}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  filterType === 'registered'
                    ? 'bg-purple-600 text-white font-bold'
                    : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
                }`}
              >
                🟣 Registered ({registrations.length})
              </button>
            )}
            {user.role === 'doctor' && (
              <button
                type="button"
                onClick={() => setFilterType('assigned')}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  filterType === 'assigned'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm ring-2 ring-amber-400'
                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-300'
                }`}
              >
                ⭐ You are Going ({doctorAssignedCount})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Calendar on Left (7 cols), Selected Day & Details on Right (5 cols) */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* CALENDAR GRID (Left side) */}
        <div className="card p-5 xl:col-span-8">
          {/* Day of Week Headers */}
          <div className="grid grid-cols-7 gap-1 border-b pb-2 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
            {DAY_NAMES.map(d => (
              <div key={d} className={d === 'Sun' ? 'text-rose-500' : ''}>
                {d}
              </div>
            ))}
          </div>

          {/* Month Days Grid */}
          <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-2">
            {calendarCells.map((cell, idx) => {
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDateStr;
              const cellEvents = (cell.events || []).filter(e => {
                if (filterType === 'camps') return e.type === 'camp';
                if (filterType === 'visits') return e.type === 'visit';
                if (filterType === 'registered') return e.isRegistered;
                if (filterType === 'assigned') return e.isAssignedDoctor;
                return true;
              });
              const hasEvents = cellEvents.length > 0;
              const hasAssignedDuty = cellEvents.some(e => e.isAssignedDoctor);

              return (
                <div
                  key={idx}
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  className={`group relative min-h-20 sm:min-h-24 cursor-pointer rounded-xl p-1.5 transition-all duration-150 flex flex-col justify-between border ${
                    isSelected
                      ? 'border-health-600 bg-health-50/50 ring-2 ring-health-500/30'
                      : hasAssignedDuty
                      ? 'border-amber-400 bg-amber-50/50 ring-2 ring-amber-400/60 shadow-xs'
                      : isToday
                      ? 'border-emerald-300 bg-emerald-50/30'
                      : cell.isCurrentMonth
                      ? 'border-slate-100 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                      : 'border-slate-100/60 bg-slate-50/40 opacity-40 hover:opacity-80'
                  }`}
                >
                  {/* Top Bar of Cell: Day Number & badges */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        isToday
                          ? 'bg-emerald-600 text-white'
                          : isSelected
                          ? 'bg-health-700 text-white'
                          : hasAssignedDuty
                          ? 'bg-amber-400 text-amber-950 font-black'
                          : cell.isCurrentMonth
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    {/* Total Events Count Indicator */}
                    {hasEvents && (
                      <span className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                        hasAssignedDuty ? 'bg-amber-200 text-amber-900 font-black' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {cellEvents.length}
                      </span>
                    )}
                  </div>

                  {/* Event Badges in Cell */}
                  <div className="mt-1 space-y-1 overflow-hidden">
                    {cellEvents.slice(0, 2).map(ev => {
                      const isCamp = ev.type === 'camp';
                      return (
                        <div
                          key={ev.id}
                          title={`${ev.title} (${ev.location})`}
                          className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${
                            ev.isAssignedDoctor
                              ? 'bg-amber-200 text-amber-950 border border-amber-400 font-black shadow-xs'
                              : ev.isRegistered
                              ? 'bg-purple-100 text-purple-900 border border-purple-200'
                              : isCamp
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                              : 'bg-blue-100 text-blue-900 border border-blue-200'
                          }`}
                        >
                          {ev.isAssignedDoctor ? '⭐ You: ' : ev.isRegistered ? '✓ Reg: ' : isCamp ? '🏕 ' : '🩺 '}
                          {ev.raw?.village_name || ev.title}
                        </div>
                      );
                    })}

                    {cellEvents.length > 2 && (
                      <div className="text-[10px] font-semibold text-slate-400 px-1">
                        +{cellEvents.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Color Key Guide */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-4">
              {user.role === 'doctor' && (
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-800">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-amber-500/60" />
                  ⭐ You are Going (Assigned Camp)
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Village Outreach Camps
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                Clinic Appointments / Doctor Visits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-purple-500" />
                Your Registered Family Members
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Click any date to see scheduled drives & join
            </span>
          </div>
        </div>

        {/* SELECTED DAY DETAILS & UPCOMING AGENDA (Right side - 4/5 cols) */}
        <div className="space-y-6 xl:col-span-4">
          {/* Selected Date Card */}
          <article className="card p-5 border-t-4 border-t-health-600 shadow-sm">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Daily Schedule
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  {selectedDateFormatted}
                </h3>
              </div>
              <span className="rounded-full bg-health-50 px-2.5 py-1 text-xs font-bold text-health-800 border border-health-200">
                {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'Event' : 'Events'}
              </span>
            </div>

            {/* List of events on this day */}
            {selectedDayEvents.length > 0 ? (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {selectedDayEvents.map(ev => {
                  const isCamp = ev.type === 'camp';
                  return (
                    <div
                      key={ev.id}
                      className={`rounded-xl p-3.5 border transition ${
                        ev.isAssignedDoctor
                          ? 'border-amber-400 bg-gradient-to-b from-amber-50/70 to-white ring-2 ring-amber-400/40 shadow-sm'
                          : ev.isRegistered
                          ? 'border-purple-200 bg-purple-50/50'
                          : isCamp
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-blue-200 bg-blue-50/40'
                      }`}
                    >
                      {/* Prominent Badge for Assigned Doctor: You are Going */}
                      {ev.isAssignedDoctor && (
                        <div className="mb-3 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-3 text-white shadow border border-emerald-500">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white font-black text-sm">🩺</span>
                              <div>
                                <div className="font-black text-sm tracking-wide flex items-center gap-1.5">
                                  You are Going!
                                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-900 uppercase">Duty Assigned</span>
                                </div>
                                <div className="text-[11px] text-emerald-100 font-medium">Duty assigned by {ev.hospitalName || 'Affiliated Hospital'}</div>
                              </div>
                            </div>
                            <span className="rounded-md bg-white/95 px-2.5 py-1 text-xs font-bold text-emerald-800 shadow-xs">Attending</span>
                          </div>
                        </div>
                      )}

                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold ${
                            ev.isAssignedDoctor
                              ? 'bg-amber-100 text-amber-950 border border-amber-300'
                              : ev.isRegistered
                              ? 'bg-purple-100 text-purple-800'
                              : isCamp
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {isCamp ? <Syringe size={12} /> : <Stethoscope size={12} />}
                          {isCamp ? (ev.campaignType || 'Outreach Camp') : 'Doctor Visit'}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {ev.time}
                        </span>
                      </div>

                      <h4 className="mt-2 font-bold text-slate-800">{ev.title}</h4>

                      {/* Camp Category / Purpose Pill */}
                      {isCamp && ev.campaignType && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                            <Target size={11} className="text-emerald-600" />
                            {ev.campaignType}
                          </span>
                        </div>
                      )}

                      <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-start gap-1.5">
                          <MapPin size={13} className="text-slate-400 shrink-0 mt-0.5" />
                          <span>
                            <strong>Location:</strong> {ev.location}
                            {ev.venue ? <span className="text-slate-500"> ({ev.venue})</span> : ''}
                          </span>
                        </div>

                        {isCamp && ev.hospitalName && (
                          <div className="flex items-center gap-1.5">
                            <Hospital size={13} className="text-emerald-600 shrink-0" />
                            <span>
                              <strong>Organized by:</strong> <span className="font-semibold text-slate-700">{ev.hospitalName}</span>
                            </span>
                          </div>
                        )}

                        {/* Assigned Doctor Display */}
                        {(ev.assignedDoctorName || ev.doctorName) && (
                          <div className="flex items-center gap-1.5">
                            <User size={13} className="text-slate-400 shrink-0" />
                            <span>
                              Attending Doctor: <strong>{ev.assignedDoctorName || ev.doctorName}</strong>
                              {ev.isAssignedDoctor && (
                                <span className="ml-1.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] px-2 py-0.5 border border-emerald-300">
                                  You are Going
                                </span>
                              )}
                            </span>
                          </div>
                        )}

                        {isCamp && (ev.targetAgeGroup || ev.targetDoses) && (
                          <div className="flex items-center gap-1.5">
                            <Users size={13} className="text-slate-400 shrink-0" />
                            <span>
                              <strong>Target:</strong> {ev.targetAgeGroup || 'All age groups'}
                              {ev.targetDoses ? <span className="ml-1 font-semibold text-emerald-700">• {ev.targetDoses} Target Doses</span> : ''}
                            </span>
                          </div>
                        )}

                        {isCamp && ev.requiredStaff && (
                          <div className="rounded-lg bg-slate-50/80 p-2 border border-slate-100">
                            <div className="flex items-center gap-1 font-semibold text-slate-700">
                              <Stethoscope size={12} className="text-health-600" /> Medical Staff Needed:
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-600 pl-4">{ev.requiredStaff}</div>
                          </div>
                        )}

                        {isCamp && ev.requiredSupplies && (
                          <div className="rounded-lg bg-blue-50/60 p-2 border border-blue-100">
                            <div className="flex items-center gap-1 font-semibold text-blue-900">
                              <Package size={12} className="text-blue-600" /> Supplies & Equipment:
                            </div>
                            <div className="mt-0.5 text-[11px] text-blue-800 pl-4">{ev.requiredSupplies}</div>
                          </div>
                        )}

                        {ev.notes && (
                          <p className="mt-1 text-xs italic text-slate-500">
                            Note: {ev.notes}
                          </p>
                        )}
                      </div>

                      {/* Registration Status or Join Action */}
                      <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2.5">
                        {ev.isAssignedDoctor ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                            <CheckCircle2 size={15} className="text-emerald-600" /> Duty Doctor Assigned — You are attending this campaign
                          </span>
                        ) : ev.isRegistered ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-700">
                            <CheckCircle2 size={14} /> You have joined this campaign
                          </span>
                        ) : isCamp && user.role === 'user' ? (
                          <button
                            type="button"
                            onClick={() => onJoinCamp(ev.raw)}
                            className="flex items-center gap-1 rounded-lg bg-health-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-health-700 transition"
                          >
                            <CalendarPlus size={13} /> Join This Camp
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-slate-400 capitalize">
                            Status: {ev.status}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-slate-400">
                <CalendarIcon size={32} className="mx-auto mb-2 opacity-40" />
                <p className="font-medium text-slate-600">No events on this day</p>
                <p className="mt-1 text-xs text-slate-400">
                  Select a date with a green 🟢, blue 🔵, or gold ⭐ dot to view scheduled programs.
                </p>
              </div>
            )}
          </article>

          {/* Quick Upcoming Agenda Preview */}
          <article className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">Next Upcoming Campaigns</h3>
              <span className="text-xs font-semibold text-health-700">
                {allUpcomingEvents.length} Total
              </span>
            </div>

            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {allUpcomingEvents.slice(0, 5).map(ev => {
                const isCamp = ev.type === 'camp';
                return (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedDateStr(ev.date)}
                    className={`flex cursor-pointer items-center justify-between rounded-xl p-2.5 text-xs transition border ${
                      ev.isAssignedDoctor
                        ? 'bg-amber-50/90 border-amber-300 hover:bg-amber-100/80 ring-1 ring-amber-400/40'
                        : 'bg-slate-50/80 hover:bg-slate-100 border-slate-100'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-slate-800 flex items-center gap-1">
                        {ev.isAssignedDoctor && <span className="text-amber-600 text-xs">⭐</span>}
                        {ev.title}
                      </div>
                      <div className="text-[11px] text-slate-500">{ev.location}</div>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <div className="font-bold text-health-700">{ev.date}</div>
                      <span
                        className={`text-[10px] font-bold ${
                          ev.isAssignedDoctor
                            ? 'text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-200'
                            : ev.isRegistered
                            ? 'text-purple-600'
                            : 'text-slate-400'
                        }`}
                      >
                        {ev.isAssignedDoctor ? 'You are Going' : ev.isRegistered ? '✓ Registered' : isCamp ? 'Camp' : 'Visit'}
                      </span>
                    </div>
                  </div>
                );
              })}

              {!allUpcomingEvents.length && (
                <p className="text-xs text-slate-400">No upcoming campaigns found</p>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

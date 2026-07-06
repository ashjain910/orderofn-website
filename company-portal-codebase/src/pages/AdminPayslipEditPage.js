import React, { useState, useEffect, useMemo } from 'react';
import { getAllUsers, getPayslipForUser, updatePayslipForUser } from '../api/googleScriptApi';
import PageLoader from '../pages/PageLoader';
import { useLoader } from '../context/LoaderProvider';

const initialState = {
  username: '', name: '', employeeCode: '', designation: '', department: '',
  employeeGroup: '', doj: '', panNo: '', gender: '', payPeriod: '', location: '',
  basic: '', specialAllowance: '', tds: '', advance: '', bank: '', bankAccountNo: '',
  uan: '', houseRentAllowance: '', lop: '', leave: '', pf: '',
};

const monthNamesFull = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

//----------------------------------------------------
// Rolling "editable window": the 3 months immediately
// before the current month (current month excluded, since
// that salary isn't finalized yet).
//----------------------------------------------------
function getLastThreeMonths(referenceDate = new Date()) {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth() + 1; // 1-12

  const periods = [];
  for (let offset = 3; offset >= 1; offset--) {
    let m = month - offset;
    let y = year;
    while (m <= 0) {
      m += 12;
      y -= 1;
    }
    periods.push({ month: m, year: y });
  }
  return periods; // oldest -> most recent
}

function getFinancialYearForMonth(month, year) {
  const fyStart = month >= 4 ? year : year - 1;
  const fyEnd = fyStart + 1;
  return {
    value: `${String(fyStart).slice(-2)}-${String(fyEnd).slice(-2)}`,
    label: `April ${fyStart} - March ${fyEnd}`,
  };
}

function buildPeriodOptions(referenceDate = new Date()) {
  const lastThree = getLastThreeMonths(referenceDate);

  const monthOptions = lastThree.map(({ month, year }) => {
    const fy = getFinancialYearForMonth(month, year);
    return {
      value: `${year}-${String(month).padStart(2, '0')}`,
      month,
      year,
      fyValue: fy.value,
      fyLabel: fy.label,
      label: `${monthNamesFull[month - 1]} ${year}`,
    };
  });

  const seen = new Set();
  const fyOptions = [];
  monthOptions.forEach(m => {
    if (!seen.has(m.fyValue)) {
      seen.add(m.fyValue);
      fyOptions.push({ value: m.fyValue, label: m.fyLabel });
    }
  });

  return { monthOptions, fyOptions };
}

const fieldGroups = [
  {
    title: 'Employee Info',
    icon: 'bi-person-vcard',
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'employeeCode', label: 'Employee Code' },
      { name: 'designation', label: 'Designation' },
      { name: 'department', label: 'Department' },
      { name: 'employeeGroup', label: 'Employee Group' },
      { name: 'doj', label: 'D.O.J' },
      { name: 'panNo', label: 'PAN No' },
      { name: 'gender', label: 'Gender' },
      { name: 'payPeriod', label: 'Pay Period' },
      { name: 'location', label: 'Location' },
      { name: 'uan', label: 'UAN' },
    ],
  },
  {
    title: 'Salary Details',
    icon: 'bi-cash-coin',
    fields: [
      { name: 'basic', label: 'Basic', type: 'number' },
      { name: 'houseRentAllowance', label: 'House Rent Allowance', type: 'number' },
      { name: 'specialAllowance', label: 'Special Allowance', type: 'number' },
      { name: 'tds', label: 'T.D.S', type: 'number' },
      { name: 'advance', label: 'Advance', type: 'number' },
      { name: 'leave', label: 'Leave', type: 'number' },
      { name: 'pf', label: 'P.F', type: 'number' },
      { name: 'lop', label: 'Loss of Pay (LOP)' },
    ],
  },
];

const AdminPayslipEditPage = () => {
  const [form, setForm] = useState(initialState);
  const [fetching, setFetching] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');
  const [editMode, setEditMode] = useState(false);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const { loading, setLoading } = useLoader();

  const { monthOptions, fyOptions } = useMemo(() => buildPeriodOptions(), []);

  const [selectedMonthValue, setSelectedMonthValue] = useState(
    monthOptions[monthOptions.length - 1].value
  );

  const selectedMonthOption =
    monthOptions.find(m => m.value === selectedMonthValue) || monthOptions[monthOptions.length - 1];

  const [selectedFY, setSelectedFY] = useState(selectedMonthOption.fyValue);

  const handleMonthSelect = (value) => {
    setSelectedMonthValue(value);
    const opt = monthOptions.find(m => m.value === value);
    if (opt) setSelectedFY(opt.fyValue);
  };

  const handleFYSelect = (fyValue) => {
    setSelectedFY(fyValue);
    const validMonths = monthOptions.filter(m => m.fyValue === fyValue);
    if (validMonths.length) {
      setSelectedMonthValue(validMonths[validMonths.length - 1].value);
    }
  };

  useEffect(() => {
    setUsersLoading(true);
    getAllUsers().then(res => { if (res.success) setUsers(res.users); setUsersLoading(false); });
  }, []);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFetch = async e => {
    e.preventDefault();
    setFetching(true); setMsg('');
    try {
      const res = await getPayslipForUser(form.username, selectedFY, selectedMonthOption.month);
      if (res.success) { setForm({ ...initialState, ...res.data, username: form.username }); setEditMode(true); }
      else { setMsg(res.message || 'Payslip not found'); setMsgType('error'); }
    } catch { setMsg('Error fetching payslip'); setMsgType('error'); }
    setFetching(false);
  };

  let formattedDoj = form.doj;
  if (form.doj && typeof form.doj === 'string' && form.doj.includes('T')) {
    const d = new Date(form.doj);
    formattedDoj = `${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()}`;
  }

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true); setMsg('');
    try {
      const res = await updatePayslipForUser({
        username: form.username, financialYear: selectedFY, name: form.name,
        employeeCode: form.employeeCode, designation: form.designation, department: form.department,
        doj: formattedDoj, employeeGroup: form.employeeGroup, panNo: form.panNo, payPeriod: form.payPeriod,
        lop: form.lop, location: form.location, basic: form.basic, houseRentAllowance: form.houseRentAllowance,
        specialAllowance: form.specialAllowance, tds: form.tds, leave: form.leave, advance: form.advance,
        pf: form.pf,
        month: selectedMonthOption.month, year: selectedMonthOption.year,
      });
      setMsg(res.success ? 'Payslip updated successfully!' : res.message || 'Error');
      setMsgType(res.success ? 'success' : 'error');
    } catch (err) {
      console.error('Error updating payslip:', err);
      setMsg('Error updating payslip');
      setMsgType('error');
    }
    setLoading(false);
  };

  const activeFYLabel = fyOptions.find(f => f.value === selectedFY)?.label;

  return (
    <div className="portal-page">
      {loading && <PageLoader />}
      <div className="row justify-content-center g-0">
        <div className="col-12 col-xl-10">

          <div className="mb-3">
            <h4 style={{ fontWeight: 700, color: '#0d1b3e', margin: 0 }}>Edit Payslip</h4>
            <p style={{ color: '#8a9ab5', fontSize: '0.88rem', margin: '2px 0 0' }}>Update salary details for a user</p>
          </div>

          {/* User + Month + FY selection */}
          <div className="portal-card mb-3">
            <div
              className="portal-card-header"
              style={{ background: 'linear-gradient(135deg, #0d1b3e 0%, #1a2f66 100%)' }}
            >
              <i className="bi bi-person-badge-fill" style={{ fontSize: '1.1rem' }}></i>
              <h5>Select User, Month & Financial Year</h5>
            </div>
            <div className="portal-card-body" style={{ padding: 24 }}>
              {msg && <div className={msgType === 'success' ? 'portal-alert-success' : 'portal-alert-error'}>{msg}</div>}
              <form onSubmit={editMode ? handleSubmit : handleFetch}>
                <div className="row g-3 align-items-end">
                  <div className="col-12 col-md-4">
                    <label className="portal-label">
                      <i className="bi bi-person" style={{ marginRight: 6 }}></i>
                      Select User
                    </label>
                    {usersLoading ? (
                      <div className="portal-input d-flex align-items-center" style={{ color: '#8a9ab5' }}>
                        <span className="spinner-border spinner-border-sm me-2"></span> Loading users…
                      </div>
                    ) : (
                      <select name="username" className="portal-select" value={form.username} onChange={handleChange} required disabled={editMode}>
                        <option value="">— Select User —</option>
                        {users.map(u => <option key={u.username} value={u.username}>{u.username}</option>)}
                      </select>
                    )}
                  </div>
                  <div className="col-12 col-md-2">
                    <label className="portal-label">
                      <i className="bi bi-calendar3" style={{ marginRight: 6 }}></i>
                      Month
                    </label>
                    <select
                      className="portal-select"
                      value={selectedMonthValue}
                      onChange={e => handleMonthSelect(e.target.value)}
                      disabled={editMode}
                    >
                      {monthOptions.map(m => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-md-3">
                    <label className="portal-label">
                      <i className="bi bi-calendar-range" style={{ marginRight: 6 }}></i>
                      Financial Year
                    </label>
                    <select
                      className="portal-select"
                      value={selectedFY}
                      onChange={e => handleFYSelect(e.target.value)}
                      disabled={editMode || fyOptions.length <= 1}
                    >
                      {fyOptions.map(fy => (
                        <option key={fy.value} value={fy.value}>{fy.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-md-3">
                    {!editMode ? (
                      <button className="portal-btn portal-btn-success w-100" type="submit" disabled={fetching || usersLoading || !form.username} style={{ justifyContent: 'center', height: 44 }}>
                        {fetching ? <><span className="spinner-border spinner-border-sm"></span> Fetching…</> : <><i className="bi bi-search"></i> Fetch</>}
                      </button>
                    ) : (
                      <button type="button" className="portal-btn-outline w-100" style={{ height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap' }}
                        onClick={() => { setForm(initialState); setEditMode(false); setMsg(''); }}>
                        <i className="bi bi-arrow-left"></i> Edit Another
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>

          {/* Edit form */}
          {editMode && (
            <form onSubmit={handleSubmit}>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  background: 'linear-gradient(135deg, #eafaf0 0%, #e0f5e9 100%)',
                  border: '1px solid #b9ecc9',
                  borderRadius: 14,
                  padding: '14px 18px',
                  marginBottom: 20,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    background: '#1c7a3f',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="bi bi-pencil-square" style={{ color: '#fff', fontSize: '1rem' }}></i>
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: '#175c31', fontSize: '0.95rem' }}>
                    {selectedMonthOption.label}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#3f8a5c' }}>
                    {form.username} &middot; {activeFYLabel}
                  </div>
                </div>
              </div>

              {fieldGroups.map(group => (
                <div className="portal-card mb-3" key={group.title}>
                  <div className="portal-card-header">
                    <i className={`bi ${group.icon}`} style={{ fontSize: '1.05rem' }}></i>
                    <h5>{group.title}</h5>
                  </div>
                  <div className="portal-card-body" style={{ padding: 24 }}>
                    <div className="row g-3">
                      {group.fields.map(f => (
                        <div className="col-12 col-md-4" key={f.name}>
                          <label className="portal-label">{f.label}</label>
                          <input
                            name={f.name}
                            type={f.type || 'text'}
                            className="portal-input"
                            value={f.name === 'doj' ? formattedDoj : (form[f.name] || '')}
                            onChange={handleChange}
                            onWheel={f.type === 'number' ? e => e.target.blur() : undefined}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
              <div className="text-end">
                <button className="portal-btn portal-btn-success" type="submit" disabled={loading} style={{ minWidth: 160, justifyContent: 'center', height: 46 }}>
                  {loading ? <><span className="spinner-border spinner-border-sm me-2"></span> Saving…</> : <><i className="bi bi-save"></i> Save Payslip</>}
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};

export default AdminPayslipEditPage;
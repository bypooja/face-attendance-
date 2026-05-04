import { collection, query, where, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';

/**
 * Normalize employee ID for comparison
 * Converts both 'EMP001' and 1 to '1'
 */
function normalizeEmpId(empId) {
  if (typeof empId === 'number') {
    return String(empId);
  } else if (typeof empId === 'string') {
    const match = empId.match(/\d+/);
    if (match) {
      return String(parseInt(match[0], 10)); // Remove leading zeros
    }
  }
  return String(empId);
}

/**
 * Ensure absent records exist for employees who didn't check in on the given date
 * @param {string} dateStr - Date in YYYY-MM-DD format
 * @returns {Promise<number>} - Number of absent records created
 */
export async function ensureAbsentRecords(dateStr) {
  try {
    // Get all active employees
    const employeesRef = collection(db, 'employees');
    const employeesQuery = query(employeesRef, where('is_active', '==', true));
    const employeesSnapshot = await getDocs(employeesQuery);
    
    const allEmployees = [];
    employeesSnapshot.forEach(doc => {
      allEmployees.push({ id: doc.id, ...doc.data() });
    });

    // Get existing attendance records for this date
    const attendanceRef = collection(db, 'attendance');
    const attendanceQuery = query(attendanceRef, where('date', '==', dateStr));
    const attendanceSnapshot = await getDocs(attendanceQuery);
    
    const records = [];
    attendanceSnapshot.forEach(doc => {
      records.push(doc.data());
    });

    // Get employee IDs that have checked in (not absent)
    const checkedInIds = new Set();
    records.forEach(r => {
      const status = r.status;
      if (status === 'present' || status === 'late') {
        const empId = r.employee_id;
        const normalizedId = normalizeEmpId(empId);
        checkedInIds.add(normalizedId);
      }
    });

    console.log(`Date: ${dateStr}, Checked in IDs:`, Array.from(checkedInIds));

    // Create absent records for employees who didn't check in
    let createdCount = 0;
    for (const emp of allEmployees) {
      const empIdNormalized = normalizeEmpId(emp.employee_id);
      
      if (!checkedInIds.has(empIdNormalized)) {
        // Check if absent record already exists
        const hasAbsent = records.some(r => 
          normalizeEmpId(r.employee_id) === empIdNormalized && r.status === 'absent'
        );
        
        if (!hasAbsent) {
          const docId = `${dateStr}_${emp.employee_id}`;
          const absentRecord = {
            employee_id: emp.employee_id,
            employee_name: emp.name,
            date: dateStr,
            status: 'absent',
            is_late: false,
            late_by_minutes: 0,
            first_seen: null,
            last_seen: null,
            total_hours: 0.0,
            effective_hours: 0.0,
            cameras_seen: '',
            detection_count: 0,
            updated_at: serverTimestamp()
          };
          
          await setDoc(doc(db, 'attendance', docId), absentRecord);
          console.log(`Created absent record for ${emp.name} (${emp.employee_id})`);
          createdCount++;
        }
      }
    }

    console.log(`Absent records created: ${createdCount}`);
    return createdCount;
    
  } catch (error) {
    console.error('Failed to ensure absent records:', error);
    throw error;
  }
}

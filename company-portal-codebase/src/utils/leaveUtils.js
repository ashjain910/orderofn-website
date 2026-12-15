// Full annual leave entitlement for an employee who was on the books for the whole year.
export const FULL_YEAR_LEAVE = 18;

// Employees joining partway through the year get a prorated entitlement:
// 1.5 days for every month remaining in the year, counting the join month itself.
// e.g. joining in February (11 months incl. Feb) => 1.5 * 11 = 16.5 days.
export function getProratedAnnualLeave(joiningDate, year = new Date().getFullYear(), fullYearTotal = FULL_YEAR_LEAVE) {
  if (!joiningDate) return fullYearTotal;

  const joined = new Date(joiningDate);
  if (isNaN(joined.getTime())) return fullYearTotal;

  const joinYear = joined.getFullYear();
  if (joinYear < year) return fullYearTotal;
  if (joinYear > year) return 0;

  const monthsRemaining = 12 - joined.getMonth();
  return Math.round((fullYearTotal / 12) * monthsRemaining * 10) / 10;
}

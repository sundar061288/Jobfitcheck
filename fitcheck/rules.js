export const DEFAULTS = { noNight: true, minScore: 60, minLpa: 0,
  places: 'chennai, bengaluru, bangalore, dubai, abu dhabi, singapore, amsterdam, zurich, stockholm, berlin, sydney, melbourne' };

export function verdict(score, f, rules = {}, gaps = 0) {
  const r = { ...DEFAULTS, ...rules }, skip = [], check = [], stretch = [];
  if (gaps) stretch.push(`${gaps} core must-have gap${gaps > 1 ? 's' : ''}.`);
  const shift = f['Shift warning'], place = f.Location.toLowerCase(), remote = /remote/i.test(f['Work policy']);
  if (r.noNight && /night/.test(shift)) skip.push('Night shift mentioned.');
  else if (shift !== 'None stated') check.push(`Ask about shift timing (“${shift}”).`);
  if (score === null) check.push('Too little information to score.');
  else if (score < 40) skip.push(`Score ${score}% is very low.`);
  else if (score < r.minScore) stretch.push(`Score is below your ${r.minScore}%.`);
  if (place !== 'not stated' && !remote && !r.places.toLowerCase().includes(place)) check.push(`Location ${f.Location} is not on your list.`);
  if (/dubai|abu dhabi|singapore|amsterdam|berlin|zurich|stockholm|sydney|melbourne/.test(place) && !remote) {
    if (/not offered/i.test(f.Visa)) skip.push('Overseas role with no visa sponsorship.');
    else check.push('Confirm visa sponsorship.');
  }
  const pay = f.Salary.match(/([\d.]+)\s*(?:[-–]\s*([\d.]+)\s*)?(?:lpa|lacs)/i);
  if (r.minLpa && pay && +(pay[2] || pay[1]) < r.minLpa) skip.push(`Pay is below ${r.minLpa} LPA.`);
  if (f['On-call'] !== 'None stated') check.push('On-call or weekend work mentioned.');
  if (f.Travel !== 'Not stated') check.push('Travel required.');
  const call = skip.length ? 'Skip' : check.length ? 'Verify' : stretch.length ? 'Stretch' : 'Apply';
  const why = [...skip, ...check, ...stretch];
  return { call, why: why.length ? why : ['No dealbreaker found. Still confirm shift timing and salary.'] };
}

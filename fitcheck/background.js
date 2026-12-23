async function badge() {
  const { jobs = [] } = await chrome.storage.local.get('jobs');
  const due = jobs.filter(j => j.status === 'Applied' && Date.now() - j.applied > 7 * 864e5).length;
  chrome.action.setBadgeText({ text: due ? String(due) : '' });
}
chrome.runtime.onInstalled.addListener(() => { chrome.alarms.create('follow', { periodInMinutes: 720 }); badge(); });
chrome.runtime.onStartup.addListener(badge);
chrome.alarms.onAlarm.addListener(badge);
chrome.storage.onChanged.addListener(badge);

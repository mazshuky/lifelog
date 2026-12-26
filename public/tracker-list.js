// What each tracker asks. The menu and the Today page show these in this order.
export const SLEEP = {
  table: 'sleep', key: 'night', field: 'rating', name: 'Sleep', icon: '😴', page: 'sleep.html', question: 'How did you sleep?',
  ownerOnly: ['note'],
  options: [
    { value: 'poor', name: 'Poor', className: 'poor' },
    { value: 'average', name: 'Average', short: 'Avg', className: 'average' },
    { value: 'good', name: 'Good', className: 'good' },
  ],
};
export const FITNESS = {
  table: 'fitness', key: 'day', field: 'done', name: 'Fitness', icon: '🏃', page: 'fitness.html', question: 'Did you exercise?',
  options: [
    { value: true, name: 'Yes', className: 'yes' },
    { value: false, name: 'No', className: 'no' },
  ],
};
export const MOOD = {
  table: 'mood', key: 'day', field: 'mood', name: 'Mood', icon: '😊', page: 'mood.html', question: 'How was your mood?',
  options: [
    { value: 'poor', name: 'Poor', face: '😞', className: 'poor' },
    { value: 'average', name: 'Average', face: '😐', short: 'Avg', className: 'average' },
    { value: 'good', name: 'Good', face: '🙂', className: 'good' },
    { value: 'excellent', name: 'Excellent', face: '😄', short: 'Exc', className: 'excellent' },
  ],
};

// Rough amounts, so any kind of reading counts. Stored as minutes, to be added up.
export const READING = {
  table: 'reading', key: 'day', field: 'minutes', name: 'Reading', icon: '📖', page: 'reading.html', question: 'Roughly how long did you read?',
  options: [
    { value: 0, name: 'None', className: 'read-none' },
    { value: 15, name: '15 min', short: '15m', className: 'read-15' },
    { value: 30, name: '30 min', short: '30m', className: 'read-30' },
    { value: 60, name: '1 hr+', short: '1h+', className: 'read-60' },
  ],
};

export const TRACKERS = [SLEEP, FITNESS, MOOD, READING];

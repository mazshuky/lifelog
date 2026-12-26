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
    { value: 'poor', name: 'Poor', className: 'poor' },
    { value: 'average', name: 'Average', short: 'Avg', className: 'average' },
    { value: 'good', name: 'Good', className: 'good' },
    { value: 'excellent', name: 'Excellent', short: 'Exc', className: 'excellent' },
  ],
};

export const TRACKERS = [SLEEP, FITNESS, MOOD];

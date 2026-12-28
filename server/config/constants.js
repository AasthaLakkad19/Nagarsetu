module.exports = {
  PRIORITIES: ['Low', 'Medium', 'High', 'Critical'],
  RESOLUTION_HOURS: { Low: 240, Medium: 120, High: 72, Critical: 24 },
  CLOSED: ['Resolved', 'Rejected'],
  PENDING: ['Submitted', 'Under Review', 'Assigned', 'On Hold', 'Reopened'],
  REOPEN_WINDOW_DAYS: 14,
  TRANSITIONS: {
    'Submitted': ['Under Review', 'Assigned', 'Rejected'],
    'Under Review': ['Assigned', 'On Hold', 'Rejected'],
    'Assigned': ['In Progress', 'Under Review', 'On Hold', 'Rejected'],
    'In Progress': ['Resolved', 'On Hold'],
    'On Hold': ['In Progress', 'Under Review', 'Rejected'],
    'Resolved': ['Reopened'],
    'Rejected': [],
    'Reopened': ['Assigned', 'In Progress', 'Under Review']
  }
};

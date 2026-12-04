const mongoose = require('mongoose');
const { TASK_STATUSES, TASK_PRIORITIES, TASK_DEFAULTS, LIMITS } = require('../config/constants');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: LIMITS.TITLE_MAX,
    },
    description: {
      type: String,
      trim: true,
      maxlength: LIMITS.DESCRIPTION_MAX,
      default: '',
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: TASK_DEFAULTS.priority,
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: TASK_DEFAULTS.status,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task must be assigned to an employee'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Indexes that support the list filters and dashboard counts
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ status: 1, priority: 1 });
taskSchema.index({ createdAt: -1 });

taskSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Task', taskSchema);

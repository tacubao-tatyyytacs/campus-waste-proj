const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    fromStatus: { type: String, default: null },
    toStatus: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedAt: { type: Date, default: Date.now },
    note: { type: String, trim: true },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    location: {
      name: { type: String, required: true, trim: true },
      lat: { type: Number },
      lng: { type: Number },
    },
    category: {
      type: String,
      enum: ['recyclable', 'biodegradable'],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    photoUrl: { type: String },
    status: {
      type: String,
      enum: ['Reported', 'Verified', 'Collected', 'Resolved'],
      default: 'Reported',
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedAt: { type: Date },
    statusHistory: [statusHistorySchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
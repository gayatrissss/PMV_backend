import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    memory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Memory',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['Future Plan', 'Birthday', 'Gift Idea', 'Important Date', 'General'],
      default: 'General',
    },
    dueDate: Date,
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;

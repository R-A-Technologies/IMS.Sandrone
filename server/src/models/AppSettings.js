import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  key: { type: String, default: 'global', unique: true },
  smtp: { host: String, port: Number, secure: Boolean, username: String, passwordEncrypted: String, fromName: String, fromEmail: String, enabled: { type: Boolean, default: false } }
}, { timestamps: true });
export default mongoose.model('AppSettings', schema);

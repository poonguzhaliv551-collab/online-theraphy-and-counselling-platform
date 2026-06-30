import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  appointments: [],
  loading: false,
  error: null
};

const appointmentSlice = createSlice({
  name: 'appointments',
  initialState,
  reducers: {
    appointmentStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    appointmentSuccess: (state, action) => {
      state.loading = false;
      state.appointments = action.payload;
    },
    appointmentFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    addAppointmentSuccess: (state, action) => {
      state.appointments.push(action.payload);
    },
    updateAppointmentStatusSuccess: (state, action) => {
      const index = state.appointments.findIndex((a) => a._id === action.payload._id);
      if (index !== -1) {
        state.appointments[index].sessionStatus = action.payload.sessionStatus;
      }
    },
    updateSessionNotesSuccess: (state, action) => {
      const index = state.appointments.findIndex((a) => a._id === action.payload._id);
      if (index !== -1) {
        state.appointments[index].sessionNotes = action.payload.sessionNotes;
      }
    },
    clearAppointmentState: (state) => {
      state.appointments = [];
      state.loading = false;
      state.error = null;
    }
  }
});

export const {
  appointmentStart,
  appointmentSuccess,
  appointmentFailure,
  addAppointmentSuccess,
  updateAppointmentStatusSuccess,
  updateSessionNotesSuccess,
  clearAppointmentState
} = appointmentSlice.actions;

export default appointmentSlice.reducer;

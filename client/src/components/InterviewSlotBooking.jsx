import React from 'react';
import api from '../api';
import { Button } from './UI';

export default function InterviewSlotBooking({
    user,
    selectedDate,
    onRefresh
}) {

    const [slots, setSlots] = React.useState([]);
    const [time, setTime] = React.useState('');
    const [message, setMessage] = React.useState('');
    const [error, setError] = React.useState('');
    const [saving, setSaving] = React.useState(false);

    const previousMatched = React.useRef(null);

    const isStudent = user.role === 'intern';

    const date = [
        selectedDate.getFullYear(),
        String(selectedDate.getMonth() + 1).padStart(2, '0'),
        String(selectedDate.getDate()).padStart(2, '0')
    ].join('-');

    // Generate 30-minute interview slots.

    const timeSlots = Array.from(
        { length: 18 },
        (_, index) => {
            const hour = 9 + Math.floor(index / 2);
            const minute = index % 2 === 0 ? '00' : '30';

            return `${String(hour).padStart(2, '0')}:${minute}`;
        }
    );

    // Convert Indian Standard Time to UTC.

    const slotStart = value =>
        new Date(`${date}T${value}:00+05:30`);

    const availableTimes = timeSlots.filter(value =>
        slotStart(value) > new Date() &&
        slotStart(value).getTime() <= Date.now() + 90 * 86400000
    );

    // Retrieve the user's submitted slots.

    const loadAvailability = React.useCallback(async () => {

        const { data } = await api.get('/interviews/availability');

        setSlots(data || []);

        const matched = (data || [])
            .filter(slot => slot.status === 'matched')
            .map(slot => slot._id)
            .sort()
            .join(',');

        if (
            previousMatched.current !== null &&
            previousMatched.current !== matched
        ) {
            await onRefresh();
        }

        previousMatched.current = matched;

    }, [onRefresh]);

    React.useEffect(() => {

        const refresh = () => {
            loadAvailability().catch(err => {
                setError(
                    err.response?.data?.message ||
                    'Unable to load availability.'
                );
            });
        };

        refresh();

        const timer = setInterval(refresh, 15000);

        return () => clearInterval(timer);

    }, [loadAvailability]);

    React.useEffect(() => {
        setTime('');
        setMessage('');
    }, [date]);

    // Submit availability and trigger automatic allocation.

    const submitSlot = async event => {

        event.preventDefault();

        if (!time) {
            setError('Please select a time.');
            return;
        }

        setSaving(true);
        setError('');
        setMessage('');

        try {

            const { data } = await api.post(
                '/interviews/availability',
                {
                    startAt: slotStart(time).toISOString()
                }
            );

            setMessage(data.message);

            await loadAvailability();
            await onRefresh();

            setTime('');

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Unable to submit the time slot.'
            );

        } finally {
            setSaving(false);
        }
    };

    // Withdraw a pending slot.

    const withdrawSlot = async id => {

        setSaving(true);
        setError('');
        setMessage('');

        try {

            const { data } = await api.delete(
                `/interviews/availability/${id}`
            );

            setMessage(data.message);

            await loadAvailability();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                'Unable to withdraw the slot.'
            );

        } finally {
            setSaving(false);
        }
    };

    const selectedSlots = slots.filter(slot => {
        const indianDate = new Date(
            new Date(slot.start).getTime() + 330 * 60000
        ).toISOString().slice(0, 10);

        return indianDate === date;
    });

    const formatTime = value => {
        return new Date(value).toLocaleTimeString('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (

        <section style={{ marginTop: 24 }}>

            <h3>
                {isStudent
                    ? 'Book an interview'
                    : 'Set interview availability'}
            </h3>

            <p className="calendar-hint">
                Selected date: {date} (IST)
            </p>

            <form
                onSubmit={submitSlot}
                style={{
                    display: 'grid',
                    gap: 12
                }}
            >

                <label>Select a 30-minute slot</label>

                <select
                    value={time}
                    onChange={e => setTime(e.target.value)}
                    disabled={saving}
                    required
                >

                    <option value="">
                        Select time
                    </option>

                    {availableTimes.map(value => (
                        <option key={value} value={value}>
                            {formatTime(slotStart(value))}
                        </option>
                    ))}

                </select>

                <Button
                    type="submit"
                    disabled={saving || !time}
                >
                    {saving
                        ? 'Saving...'
                        : isStudent
                            ? 'Request interview'
                            : 'Publish availability'}
                </Button>

            </form>

            {message && (
                <p role="status" style={{ color: '#16a34a' }}>
                    {message}
                </p>
            )}

            {error && (
                <p role="alert" style={{ color: '#dc2626' }}>
                    {error}
                </p>
            )}

            <h4 style={{ marginTop: 20 }}>
                My submitted slots
            </h4>

            {selectedSlots.length === 0 && (
                <p>No slots submitted for this date.</p>
            )}

            {selectedSlots.map(slot => (

                <div
                    key={slot._id}
                    style={{
                        padding: 12,
                        marginBottom: 10,
                        border: '1px solid #7885a355',
                        borderRadius: 8
                    }}
                >

                    <strong>
                        {formatTime(slot.start)} -
                        {formatTime(slot.end)}
                    </strong>

                    <p>
                        {slot.status === 'matched'
                            ? 'Matched — check your calendar'
                            : 'Waiting for a match'}
                    </p>

                    {slot.status === 'open' && (
                        <Button
                            type="button"
                            variant="secondary"
                            disabled={saving}
                            onClick={() => withdrawSlot(slot._id)}
                        >
                            Withdraw
                        </Button>
                    )}

                </div>

            ))}

        </section>
    );
}
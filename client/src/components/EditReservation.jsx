import { useState } from 'react';
import { Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router';
import { TheaterMap } from './TheaterMap.jsx';

//component to edit an existing reservation using the map 
function EditReservation(props) {
  const { seats, reservation, isOwn, updateReservation, disabled } = props;

  //ids currently belonging to this reservation
  const initialIds = reservation.seats.map((s) => s.id);

  //selection starts from the current seats of the reservation
  const [selectedIds, setSelectedIds] = useState(initialIds);
  const [errorMessage, setErrorMessage] = useState('');

  const navigate = useNavigate();
  //if isOwn===true --> owned reservation edited, return to My Reservations
  //else a reservation owned by another used has been edited (by admin), return to All Reservations
  const returnTo = isOwn ? '/reservations' : '/reservations/all';

  const handleToggle = (seat) => {
    setErrorMessage('');
    if (selectedIds.includes(seat.id)) { //if selected
      setSelectedIds(selectedIds.filter((id) => id !== seat.id)); //deselection
    } else {
      setSelectedIds([...selectedIds, seat.id]); //selection
    }
  };

  const handleSave = () => {
    setErrorMessage('');

    //PERSONAL DESIGN NOTE: a reservation must always keep at least one seat
    //I adopted this approach to avoid the removal of reservation due accidental errors 
    //example: user is removing seats, missclicking removed also the only seat he wants to keep
    //         and the system deletes the reservation due the not intentional user error.
    if (selectedIds.length === 0) {
      setErrorMessage('A reservation must have at least one seat. To remove all, delete the reservation.');
      return;
    }
    updateReservation(reservation.id, selectedIds, returnTo);
  };

  return (
    <>
      <h2 className="my-3">Edit Reservation</h2>

      {errorMessage
        ? <Alert variant="danger" dismissible onClose={() => setErrorMessage('')}>{errorMessage}</Alert>
        : null
      }

      <p>Click a free seat to add it, or a seat you reserved to remove it.</p>

      <Button className="my-2" variant="primary" onClick={handleSave} disabled={disabled}>Save changes</Button>
      <Button className="my-2 mx-2" variant="danger" onClick={() => navigate(returnTo)}>Cancel</Button>

      {/* mineIds keeps the original reserved seats highlighted also if not selected, 
          so the user can visualize them while editing */}
      <TheaterMap seats={seats}
        selectedIds={selectedIds}
        mineIds={initialIds}
        selectable={true}
        onToggle={handleToggle}
        legend="edit" />
    </>
  );
}

export { EditReservation };

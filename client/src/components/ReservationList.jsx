import { useState } from 'react';
import { Table, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router';

//RESERVATION ROW COMPONENT shows seats and edit/delete actions
//ADMIN VIEW: it also shows the owner (name + email)
function ReservationRow(props) {
  const { reservation, adminView, deleteReservation, disabled } = props;

  const navigate = useNavigate();

  //USABILITY IDEA: confirmation state to avoid erroneous deletion of reservation
  //when true --> ask the user to confirm the deletion
  const [confirming, setConfirming] = useState(false);

  //seats as a readable string --> example: "A1, A2, B5"
  const seatsLabel = reservation.seats.map((s) => `${s.row}${s.seatNumber}`).join(', ');

  return (
    <tr>
      {adminView
        ? <td>{reservation.userName}<br />{reservation.userEmail}</td>
        : null
      }

      <td>
        {seatsLabel}
      </td>

      <td>
        {reservation.seats.length}
      </td>

      <td>
        {/* buttons are disabled while an operation is in progress, to prevent double submissions */}

        {confirming
          ? <>
              {/* confirmation step: ask before actually deleting */}
              <span className="mx-1">Delete this reservation?</span>
              <Button variant="danger" size="sm" className="mx-1" disabled={disabled}
                onClick={() => deleteReservation(reservation.id)}>
                <i className="bi bi-check-lg" /> Confirm
              </Button>
              <Button variant="secondary" size="sm" className="mx-1" disabled={disabled}
                onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </>
          : <>
              {/* normal step: edit and delete actions */}
              <Button variant="warning" size="sm" className="mx-1" disabled={disabled}
                onClick={() => navigate(`/reservations/${reservation.id}/edit`)}>
                <i className="bi bi-pencil" /> Edit
              </Button>
              <Button variant="danger" size="sm" className="mx-1" disabled={disabled}
                onClick={() => setConfirming(true)}>
                <i className="bi bi-trash" /> Delete
              </Button>
            </>
        }

      </td>

    </tr>
  );
}

//RESERVATION TABLE
//props:
//   reservations --> the list to show
//   adminView --> show or not reservation owner
//   deleteReservation(id)
//   disabled --> buttons are disabled when operation in progress
function ReservationList(props) {
  
  const { reservations, adminView = false, deleteReservation, disabled } = props;

  const navigate = useNavigate();

  return (
    <>
      <div className="d-flex flex-row justify-content-between align-items-center">

        <h2 className="my-3">{adminView ? 'All Reservations (admin)' : 'My Reservations'}</h2>

        {/* in admin view (in which there are reservations of other users)
            there is no "new reservation" button, BUT
            "new reservation" button is always available in My Reservation (/reservations)
            for any logged-in user (admin or just normal user) 
        */}

        {!adminView
          ? <Button variant="success" disabled={disabled}
              onClick={() => navigate('/reservations/new')}>
              <i className="bi bi-plus-lg" /> New reservation
            </Button>
          : null
        }
      </div>

      {reservations.length === 0
        ? <p>
            {adminView
              ? 'There are no reservations in the system.'
              : "You have no reservations yet. Click 'New reservation' to create one."}
          </p>
        : <Table striped bordered hover>
            <thead>
              <tr>
                {adminView ? <th>Owner</th> : null}
                <th>Seats</th>
                <th>How many</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <ReservationRow key={r.id} reservation={r}
                  adminView={adminView} deleteReservation={deleteReservation}
                  disabled={disabled} />
              ))}
            </tbody>
          </Table>
      }
    </>
  );
}

export { ReservationList };
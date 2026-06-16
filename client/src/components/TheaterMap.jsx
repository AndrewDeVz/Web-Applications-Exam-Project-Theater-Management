import { Button } from 'react-bootstrap';

// the theater map is a "grid" of seats grouped by row
// each seat is a small button colored by status
// colors:
//   free normal   -> light + border (white with border)
//   free premium  -> warning (gold)
//   reserved      -> danger (red)
//   selected      -> info (blue)
//   mine, to keep -> success (green)
//   mine, to remove -> success (green) WITH RED BORDER 

//decide the seat color
function seatVariant(seat, selectedIds, mineIds) {
  const isMine = mineIds && mineIds.includes(seat.id);
  const isSelected = selectedIds && selectedIds.includes(seat.id);

  //owned seat during edit phase, it's mine and I want to keep it
  if (isMine && isSelected) {
    return 'success';
  }
  //owned seat that will be removed in edit phase (with red border added in Seat)
  if (isMine && !isSelected) {
    return 'success';
  }
  //free seat selected
  if (isSelected) {
    return 'info';
  }
  //reserved seat (by anyone)
  if (seat.status === 'reserved') {
    return 'danger';
  }
  //free premium seat or free normal seat
  return seat.category === 'premium' ? 'warning' : 'light';
}

//tell if a seat is an owned seat marked for removal
function isToBeRemoved(seat, selectedIds, mineIds) {
  const isMine = mineIds && mineIds.includes(seat.id);
  const isSelected = selectedIds && selectedIds.includes(seat.id);
  return isMine && !isSelected;
}

//SEAT COMPONENT
function Seat(props) {
  const { seat, selectedIds, mineIds, selectable, onToggle } = props;

  const variant = seatVariant(seat, selectedIds, mineIds);

  //during edit show it with a red border to differentiate it from the kept ones (plain green)
  const toBeRemoved = isToBeRemoved(seat, selectedIds, mineIds);

  //a seat can be clicked only in selection mode and 
  //only if it's free or already part of this reservation when editing
  const isMine = mineIds && mineIds.includes(seat.id);
  const isFree = seat.status === 'free';
  const clickable = selectable && (isFree || isMine);

  return (
    <Button
      variant={variant}
      size="sm"
      className={toBeRemoved ? 'm-1' : 'm-1 border'}
      style={toBeRemoved
              ? { width: '46px', border: '3px solid #dc3545' }
              : { width: '46px' }
            }
      disabled={!clickable}
      onClick={() => onToggle(seat)} //handleToggle passed as props onToggle by parent ReservationForm/EditReservationForm
    >
      {seat.row}{seat.seatNumber}
    </Button>
  );
}

//SEAT ROW COMPONENT
function SeatRow(props) {
  const { rowLetter, seats, selectedIds, mineIds, selectable, onToggle } = props;

  return (
    <div className="d-flex flex-row align-items-center justify-content-center">
      <span className="fw-bold mx-2" style={{ width: '20px' }}>{rowLetter}</span>
      {seats.map((seat) => (
        <Seat key={seat.id} seat={seat}
          selectedIds={selectedIds} mineIds={mineIds}
          selectable={selectable} onToggle={onToggle} />
      ))}
    </div>
  );
}

//MAP COMPONENT
//props are
//   seats: the full seat list (with status)
//   selectedIds: ids selected right now (green)
//   mineIds: ids of the reservation being viewed/edited (blue)
//   selectable: whether seats can be clicked
//   onToggle: handleToggle(seat) when a seat is clicked
function TheaterMap(props) {
  const { seats, selectedIds = [], mineIds = [], selectable = false, onToggle = () => {}, legend = 'public' } = props;

  //group the seats by row letter with alphabetical order (A, B, C, ...)
  const rows = {};
  seats.forEach((seat) => {
    if (!rows[seat.row]) {
      rows[seat.row] = []; //reminder note: server handles row as A: [ {row: "A", seatNumber: 1}, {row: "A", seatNumber: 2} ]
    }
    rows[seat.row].push(seat);
  });
  const rowLetters = Object.keys(rows).sort();

  return (
    <div className="my-3">

      {/*the "screen/stage" indicator on top*/}
      <div className="text-center bg-dark text-white py-2 mb-3 rounded mx-auto" style={{ maxWidth: '650px' }}> STAGE </div>

      {rowLetters.map((letter) => (
        <SeatRow key={letter} rowLetter={letter} seats={rows[letter]}
          selectedIds={selectedIds} mineIds={mineIds}
          selectable={selectable} onToggle={onToggle} />
      ))}

      {/*legend explaining the colors*/}
      <div className="d-flex flex-row justify-content-center flex-wrap mt-4">
        <span className="badge bg-light text-dark border m-1">Free normal</span>
        <span className="badge bg-warning text-dark m-1">Free premium</span>
        <span className="badge bg-danger m-1">Reserved</span>
        {/*only in create o edit */}
        {legend === 'create' || legend === 'edit'
          ? <>
              <span className="badge bg-success m-1">In this reservation</span>
              <span className="badge bg-info m-1">Selected now</span>
            </>
          : null
        }
        {/* only in edit */}
        {legend === 'edit'
          ? <span className="badge bg-success m-1"
              style={{ border: '3px solid #dc3545' }}>To be removed</span>
          : null
        }
      </div>

    </div>
  );
}

export { TheaterMap };

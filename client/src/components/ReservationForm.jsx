import { useState } from 'react';
import { Form, Button, Alert, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router';
import { TheaterMap } from './TheaterMap.jsx';

//form to create a new reservation
//two modes that can be chosen with a radio button:
//   manual    --> the user clicks free seats on the map
//   automatic --> the user gives a number and a category
//form component is used to get data and the actual creation is performed via props.createReservation
function ReservationForm(props) {
  const { seats, createReservation, disabled } = props;

  //state for 'manual' or 'automatic' reservation
  const [mode, setMode] = useState('manual');

  //manual mode: ids selected on the map
  const [selectedIds, setSelectedIds] = useState([]);

  //automatic mode: number of seats and category
  const [count, setCount] = useState(1);
  const [category, setCategory] = useState('normal');

  const [errorMessage, setErrorMessage] = useState('');

  const navigate = useNavigate();

  //toggle a seat in the manual selection
  const handleToggle = (seat) => {
    setErrorMessage(''); //clean previous error message
    //if seats has been already selected
    if (selectedIds.includes(seat.id)) {
      //deselect those seats
      setSelectedIds(selectedIds.filter((id) => id !== seat.id));
    } else {
      //in this case seats were not selected --> select them
      setSelectedIds([...selectedIds, seat.id]);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setErrorMessage('');

    if (mode === 'manual') {
      //user submits reservation with 0 seats
      //at least one seat must be selected
      if (selectedIds.length === 0) {
        setErrorMessage('Please select at least one seat on the map');
        return;
      }
      createReservation({ seatIds: selectedIds });

    } else {
      //automatic
      const n = parseInt(count);
      //count must be a positive integer
      if (isNaN(n) || n < 1) {
        setErrorMessage('Please insert a valid number of seats');
        return;
      }
      createReservation({ count: n, category: category });
    }
  };

  //personal idea to improve usability 
  //number of free seats per category 
  //shown as a hint for automatic mode
  const freeNormal = seats.filter((s) => s.status === 'free' && s.category === 'normal').length;
  const freePremium = seats.filter((s) => s.status === 'free' && s.category === 'premium').length;

  return (
    <>
      <h2 className="my-3">New Reservation</h2>

      {errorMessage
        ? <Alert variant="danger" dismissible onClose={() => setErrorMessage('')}>{errorMessage}</Alert>
        : null
      }

      <Form onSubmit={handleSubmit}>

        <Form.Group className="mb-3">
          {/* radio button --> use same name to define the same group used to choose the mode */}
          <Form.Check type="radio" label="Manual selection (click the seats on the map)"
            name="mode" id="mode-manual"
            checked={mode === 'manual'}
            onChange={() => { setMode('manual'); setErrorMessage(''); }} />
          <Form.Check type="radio" label="Automatic assignment (choose number and category)"
            name="mode" id="mode-automatic"
            checked={mode === 'automatic'}
            onChange={() => { setMode('automatic'); setErrorMessage(''); }} />
        </Form.Group>

        {mode === 'automatic'
          ? <Row className="mb-3">
              <Col xs={6}>
                <Form.Group>
                  <Form.Label>Number of seats</Form.Label>
                  <Form.Control type="number" min={1} value={count}
                    onChange={(event) => setCount(event.target.value)} />
                </Form.Group>
              </Col>
              <Col xs={6}>
                <Form.Group>
                  <Form.Label>Category</Form.Label>
                  <Form.Select value={category} onChange={(event) => setCategory(event.target.value)}>
                    <option value="normal">Normal ({freeNormal} free)</option>
                    <option value="premium">Premium ({freePremium} free)</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
          : null
        }

        <Button className="my-2" variant="primary" type="submit" disabled={disabled}>Confirm reservation</Button>
        <Button className="my-2 mx-2" variant="danger" onClick={() => navigate('/reservations')}>Cancel</Button>

        {/* in manual mode the map is selectable; in automatic it is shown read-only */}
        <TheaterMap seats={seats}
          selectedIds={mode === 'manual' ? selectedIds : []}
          mineIds={[]}
          selectable={mode === 'manual'}
          onToggle={handleToggle}
          legend="create" />

      </Form>
    </>
  );
}

export { ReservationForm };

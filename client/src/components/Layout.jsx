import { useEffect } from 'react';
import { Row, Col, Button, Alert, Spinner } from 'react-bootstrap';
import { Outlet, Link, useParams, Navigate } from 'react-router';

import { NavigationBar } from './NavigationBar.jsx';
import { TheaterMap } from './TheaterMap.jsx';
import { ReservationForm } from './ReservationForm.jsx';
import { EditReservation } from './EditReservation.jsx';
import { ReservationList } from './ReservationList.jsx';


function NotFoundLayout() {
  return (
    <>
      <h2>Route not valid!</h2>
      <Link to="/">
        <Button variant="primary">Go back to the main page.</Button>
      </Link>
    </>
  );
}


function GenericLayout(props) {
  
  const { user, loggedInTotp, logout, errorMsg, resetErrorMsg, successMsg, resetSuccessMsg } = props;

  return (
    <>
      <Row>
        <Col>
          <NavigationBar user={user} loggedInTotp={loggedInTotp} logout={logout} />
        </Col>
      </Row>

      {errorMsg
        ? <Row>
            <Col>
              <Alert className="m-2" variant="danger" dismissible onClose={resetErrorMsg}>{errorMsg}</Alert>
            </Col>
          </Row>
        : null
      }

      {successMsg
        ? <Row>
            <Col>
              <Alert className="m-2" variant="success" dismissible onClose={resetSuccessMsg}>{successMsg}</Alert>
            </Col>
          </Row>
        : null
      }

      <Row>
        <Col className="p-3">
          <Outlet />
        </Col>
      </Row>
    </>
  );
}

//public map page, read-only and accessible to everyone
function MapLayout(props) {
  const { seats, user } = props;
  return (
    <>
      <div className="d-flex flex-row justify-content-between align-items-center">
        <h2 className="my-3">Theater Map: Web Application Exam Show!</h2>
        {/* the "new reservation" shortcut is shown here only to logged-in users
            non-logged-in users just see the read-only map */}
        {user
          ? <Link to="/reservations/new">
              <Button variant="success">
                <i className="bi bi-plus-lg" /> New reservation
              </Button>
            </Link>
          : null
        }
      </div>
      <p>The map shows all seats and their current status.{user ? null : ' Login to make a reservation.'}</p>
      <TheaterMap seats={seats} selectable={false} />
    </>
  );
}

//my reservations page --> logged-in user sees his reservations
function MyReservationsLayout(props) {
  const { reservations, refreshReservations, deleteReservation, disabled } = props;
  
  //USABILITY NOTE FOR MULTI-USERS: 
  //refresh the data every time the user opens this page from navbar,
  //so changes made in the meantime are updated 
  //(example: an admin editing one of these reservations)
  useEffect(() => {
    refreshReservations();
  }, []);
  
  return (
    <ReservationList reservations={reservations} adminView={false}
      deleteReservation={deleteReservation} disabled={disabled} />
  );
}

//admin view of all reservations
function AllReservationsLayout(props) {
  const { allReservations, refreshAllReservations, deleteReservation, disabled } = props;
  
  //USABILITY NOTE FOR MULTI-USERS: 
  //refresh the data every time the admin opens this page from navbar,
  //so changes made in the meantime are updated 
  //(example: another user editing their reservations)
  useEffect(() => {
    refreshAllReservations();
  }, []);
  
  return (
    <ReservationList reservations={allReservations} adminView={true}
      deleteReservation={deleteReservation} disabled={disabled} />
  );
}

//new reservation page
function NewReservationLayout(props) {
  const { seats, createReservation, disabled } = props;
  return (
    <ReservationForm seats={seats} createReservation={createReservation} disabled={disabled} />
  );
}

//edit reservation page --> reads :id from the route and finds the reservation
//it can come from the user's own list or the admin's full list
function EditReservationLayout(props) {
  const { seats, reservations, allReservations, updateReservation, disabled } = props;
  const { reservationId } = useParams(); //read :id AS STRING from the URL 

  //look for the reservation in the lists available to this user
  //own reservations always 
  //all reservations when admin
  const idNum = parseInt(reservationId); //need id as integer (it was a string)
  const all = allReservations ? allReservations : []; //allReservations is empty if not an admin
  
  //reservation can be or mine, so find in reservations
  //or owned by others, so find it in all (if not admin, all is empty)
  const ownReservation = reservations.find((r) => r.id === idNum);
  const reservation = ownReservation || all.find((r) => r.id === idNum);

  //isOwn tells if the reservation belongs to the logged-in user
  //it is used by EditReservation to decide where to go back after saving the modification
  const isOwn = ownReservation ? true : false;

  return (
    <>
      {reservation
        ? <EditReservation seats={seats} reservation={reservation} isOwn={isOwn}
            updateReservation={updateReservation} disabled={disabled} />
        : <Navigate to="/reservations" />
      }
    </>
  );
}

//spinner loading indicator for the first time data is loaded
function LoadingLayout() {
  return (
    <Row>
      <Col className="text-center p-5">
        <Spinner animation="border" />
        <p className="mt-3">Loading...</p>
      </Col>
    </Row>
  );
}

export {
  NotFoundLayout, GenericLayout, MapLayout,
  MyReservationsLayout, AllReservationsLayout,
  NewReservationLayout, EditReservationLayout, LoadingLayout
};

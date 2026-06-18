import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

import { useEffect, useState } from 'react';
import { Container } from 'react-bootstrap';
import { Routes, Route, Navigate, useNavigate } from 'react-router';

import {
  NotFoundLayout, GenericLayout, MapLayout,
  MyReservationsLayout, AllReservationsLayout,
  NewReservationLayout, EditReservationLayout, LoadingLayout
} from './components/Layout.jsx';
import { LoginForm, TotpForm } from './components/AuthComponents.jsx';

import API from './API.js';

function App() {

  //STATES

  //seat list
  //REMINDER: each seat is an object {id, row, seatNumber, category}}
  const [seats, setSeats] = useState([]);

  //REMINDER: here each reservation is an object {id, userId, seats: [...] }
  //logged-in user reservations
  const [reservations, setReservations] = useState([]);
  // all reservations (only loaded when admin + 2FA)
  const [allReservations, setAllReservations] = useState([]);

  //true until data load completes
  const [loading, setLoading] = useState(true);

  //true while a create/update/delete is in progress to disable the button
  const [disabled, setDisabled] = useState(false);

  //error message
  const [errorMsg, setErrorMsg] = useState('');

  //success message
  const [successMsg, setSuccessMsg] = useState('');

  //auth states
  const [user, setUser] = useState(undefined);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loggedInTotp, setLoggedInTotp] = useState(false);




  const navigate = useNavigate();


  //handle errors --> read the message from the server error, 
  //show it, and AFTER A WHILE refresh the data from the server
  //USABILITY NOTE: setTimeout used to give time to the user
  //                to read the errorMsg before refresh
  function handleError(err) {
    
    let errMsg = 'Unknown error'; //let because it will be reassigned

    //err.errors --> server sends errors array
    if (err.errors) {
      //into the array are contained objects with msg field
      if (err.errors[0].msg) {
        //example: invalid category returns {errors: [{msg: "Invalid category", ...}]}
        errMsg = err.errors[0].msg;
      }
    } 
    //otherwise server returns error string 
    else if (err.error) {
      //example: already reserved seats returns {error: "Some seats are already reserved by another user"}.
      errMsg = err.error;
    }

    //if server reports CONFLICT SEATS show them for usability
    if (err.conflictSeats && err.conflictSeats.length > 0) {
      errMsg = errMsg + ': ' + err.conflictSeats.join(', ');
      //may be that client data are not aligned with server --> refresh data
      setTimeout(() => { refreshSeats(); refreshReservations(); }, 2000);
    } 
    //if server reports WAITING SEATS show them for usability
    else if (err.waitingSeats && err.waitingSeats.length > 0) {
      errMsg = errMsg + ': ' + err.waitingSeats.join(', ');
    }

    setSuccessMsg('');
    setErrorMsg(errMsg);

    if (errMsg === 'Not authenticated') {
      //session expired --> reset the auth state and refresh public data
      setTimeout(() => {
        setUser(undefined);
        setLoggedIn(false);
        setLoggedInTotp(false);
        refreshSeats();
      }, 2000);
    } 
  }




  //check if a session already exists at mount time 
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const u = await API.getUserInfo();
        setLoggedIn(true);
        setUser(u);
        if (u.isTotp) {
          setLoggedInTotp(true);
        }
      } catch (err) {
        //not authenticated yet nothing to do
      }
    };
    checkAuth();
  }, []);

  //the success message disappears on its own after a few seconds
  useEffect(() => {
    if (successMsg !== '') {
      const timer = setTimeout(() => setSuccessMsg(''), 4000);
      return () => clearTimeout(timer);
    }
  }, [successMsg]);

  //load the public seat map on mount
  useEffect(() => {
    API.getAllSeats()
      .then((list) => setSeats(list))
      .catch((err) => handleError(err))
      .finally(() => setLoading(false));
  }, []);

  //when the user logs in/out load their reservations
  useEffect(() => {
    if (loggedIn) {
      refreshReservations();
    } else {
      setReservations([]);
    }
  }, [loggedIn]);

  //when the admin completes the 2FA load all reservations
  useEffect(() => {
    if (loggedInTotp) {
      refreshAllReservations();
    } else {
      setAllReservations([]);
    }
  }, [loggedInTotp]);




  //REFRESH FUNCTIONS --> update client data taking updated data from the server

  const refreshSeats = () => {
    API.getAllSeats()
      .then((list) => setSeats(list))
      .catch((err) => handleError(err));
  };

  const refreshReservations = () => {
    API.getMyReservations()
      .then((list) => setReservations(list))
      .catch((err) => handleError(err));
  };

  const refreshAllReservations = () => {
    API.getAllReservations()
      .then((list) => setAllReservations(list))
      .catch((err) => handleError(err));
  };




  //RESERVATION OPERATIONS

  //create a reservation (manual or automatic) then refresh and go to the list
  const createReservation = (payload) => {
    
    setDisabled(true); //disable the button to avoid two operations

    API.createReservation(payload)
      .then(() => {
        setErrorMsg('');
        setSuccessMsg('Reservation created successfully');
        refreshSeats();
        refreshReservations();
        if (loggedInTotp) {
          refreshAllReservations();
        }
        navigate('/reservations');
      })
      .catch((err) => handleError(err))
      .finally(() => setDisabled(false));
  };

  //update reservation then refresh and go to the list
  const updateReservation = (reservationId, seatIds, returnTo = '/reservations') => {
    
    setDisabled(true); //disable the button to avoid two operations

    API.updateReservation(reservationId, seatIds)
      .then(() => {
        setErrorMsg('');
        setSuccessMsg('Reservation updated successfully');
        refreshSeats();
        refreshReservations();
        if (loggedInTotp) {
          refreshAllReservations();
        }
        navigate(returnTo);
      })
      .catch((err) => handleError(err))
      .finally(() => setDisabled(false));
  };

  //delete a reservation then refresh
  const deleteReservation = (reservationId) => {

    setDisabled(true); //disable the button to avoid two operations

    API.deleteReservation(reservationId)
      .then(() => {
        setErrorMsg('');
        setSuccessMsg('Reservation deleted successfully');
        refreshSeats();
        refreshReservations();
        if (loggedInTotp) {
          refreshAllReservations();
        }
      })
      .catch((err) => handleError(err))
      .finally(() => setDisabled(false));
  };




  //AUTH OPERATIONS

  //the LoginForm perform the login calling the API with credentials
  //if there's an error LoginForm handles the error
  //it success --> LoginForm passes loginSuccessful to App
  const loginSuccessful = (u) => {
    setUser(u);
    setLoggedIn(true);
    setErrorMsg('');
    //the useEffect on loggedIn will load the reservations
  };

  const doLogOut = async () => {
  try {
    await API.logOut();
  } catch (err) {
    //cannot do anything more if logout fails: just avoid uncaught rejected promise
    console.log(err);
  } finally {
    //clean up
    setLoggedIn(false);
    setUser(undefined);
    setLoggedInTotp(false);
    setReservations([]);
    setAllReservations([]);
    navigate('/');
  }
};

//cancel from the TOTP step to return back to login (without being authenticated)
const cancelTotpLogin = async () => {
  try {
    await API.logOut();
  } catch (err) {
    console.log(err);
  } finally {
    setLoggedIn(false);
    setUser(undefined);
    setLoggedInTotp(false);
    setReservations([]);
    setAllReservations([]);
    navigate('/login'); //difference here compared to doLogOut 
  }
};


  return (
    <Container fluid>
      
      <Routes>

        <Route path="/" element={
                                  <GenericLayout user={user} loggedInTotp={loggedInTotp} logout={doLogOut}
                                  errorMsg={errorMsg} resetErrorMsg={() => setErrorMsg('')}
                                  successMsg={successMsg} resetSuccessMsg={() => setSuccessMsg('')} />
                                }>

          {/*Public Map*/}
          <Route index element={loading ? <LoadingLayout /> : <MapLayout seats={seats} user={user} />} />


          {/* owner reservations available to everyone logged in
              This route cannot be reached through the normal application flow without being logged in. 
              A not-logged-in user could reach it via direct URL and 
              in that case he is silently redirected to the login page. 
          */}
          <Route path="reservations" element={loading 
                                              ? <LoadingLayout />
                                              : (loggedIn
                                                  ? <MyReservationsLayout reservations={reservations}
                                                      refreshReservations={refreshReservations}
                                                      deleteReservation={deleteReservation} disabled={disabled} />
                                                  : <Navigate replace to="/login" />)
                                            } 
          />


          {/* admin view with all reservations */}
          <Route path="reservations/all" element={loading 
                                                  ? <LoadingLayout />
                                                  : (loggedIn && loggedInTotp
                                                      ? <AllReservationsLayout allReservations={allReservations}
                                                          refreshAllReservations={refreshAllReservations}
                                                          deleteReservation={deleteReservation} disabled={disabled} />
                                                      : <Navigate replace to="/reservations" />)
                                                } 
          />


          {/* new reservation only for logged-in users 
              This route cannot be reached through the normal application flow without being logged in. 
              A not-logged-in user could reach it via direct URL and 
              in that case he is silently redirected to the login page. 
          */}
          <Route path="reservations/new" element={loading
                                                  ? <LoadingLayout />
                                                  : (loggedIn
                                                      ? <NewReservationLayout seats={seats} createReservation={createReservation} disabled={disabled} />
                                                      : <Navigate replace to="/login" />)
                                                } 
          />

          {/* edit reservation only for logged-in users 
              This route cannot be reached through the normal application flow without being logged in. 
              A not-logged-in user could reach it via direct URL and 
              in that case he is silently redirected to the login page. 
          */}
          <Route path="reservations/:reservationId/edit" element={loading
                                                                  ? <LoadingLayout />
                                                                  : (loggedIn
                                                                      ? <EditReservationLayout seats={seats} reservations={reservations}
                                                                           allReservations={allReservations} updateReservation={updateReservation} 
                                                                           disabled={disabled} />
                                                                      : <Navigate replace to="/login" />)
                                                                  } 
          />

        </Route>


        {/* login with optional TOTP step for admins */}
        <Route path="/login" element={
                                      <LoginWithTotp loginSuccessful={loginSuccessful}
                                        loggedIn={loggedIn} user={user} loggedInTotp={loggedInTotp}
                                        setLoggedInTotp={setLoggedInTotp} cancelTotpLogin={cancelTotpLogin} />
                                      } 
        />

        {/* anything else */}
        <Route path="/*" element={<NotFoundLayout />} />

      </Routes>
    </Container>
  );
}

//decision about what to show on /login depending on the auth state
// - not logged in            -> the login form
// - logged in, can do TOTP   -> the TOTP form
// - logged in, cannot do TOTP -> go to the home (normal user)
//the admin can also skip the TOTP (handled inside TotpForm) and stay as a normal user
//it's possible to go back to the login from TOTP page
function LoginWithTotp(props) {
  if (props.loggedIn) {
    if (props.user.canDoTotp) {
      if (props.loggedInTotp) {
        return <Navigate replace to="/" />;
      } else {
        return <TotpForm totpSuccessful={() => props.setLoggedInTotp(true)} 
                  cancelTotpLogin={props.cancelTotpLogin} />;
      }
    } else {
      return <Navigate replace to="/" />;
    }
  } else {
    return <LoginForm loginSuccessful={props.loginSuccessful} />;
  }
}

export default App;

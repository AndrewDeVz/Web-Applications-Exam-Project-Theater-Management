import 'bootstrap-icons/font/bootstrap-icons.css';
import { Navbar, Nav, Button } from 'react-bootstrap';
import { Link } from 'react-router';

//NAVIGATION BAR COMPONENT
const NavigationBar = (props) => {
  const { user, loggedInTotp, logout } = props;

  return (
    <Navbar bg="primary" variant="dark" expand="md" className="px-3">

      <Navbar.Brand as={Link} to="/">
        <i className="bi bi-ticket-perforated mx-2" />
        Andrew's Theater
      </Navbar.Brand>

      <Nav className="me-auto">
        <Nav.Link as={Link} to="/">Map</Nav.Link>
        {/* the reservations area is shown only to logged-in users */}
        {user ? <Nav.Link as={Link} to="/reservations">My Reservations</Nav.Link> : null}
        {/* the admin view of all reservations, only after the 2FA step */}
        {user && loggedInTotp ? <Nav.Link as={Link} to="/reservations/all">All Reservations</Nav.Link> : null}
      </Nav>

      <Nav>
        {user
          ? <div className="d-flex align-items-center">
              <Navbar.Text className="mx-2">
                Signed in as: {user.name}
                {loggedInTotp ? <span className="badge bg-warning text-dark mx-2">admin (2FA)</span> : null}
              </Navbar.Text>
              <Button variant="outline-light" onClick={logout}>Logout</Button>
            </div>
          : <Button variant="outline-light" as={Link} to="/login">Login</Button>
        }
      </Nav>

    </Navbar>
  );
};

export { NavigationBar };
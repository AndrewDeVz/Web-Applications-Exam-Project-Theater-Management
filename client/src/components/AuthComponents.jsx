import { useState } from 'react';
import { Form, Button, Alert, Container, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router';
import API from '../API.js';

//login form with email and password
//credentials are pre-filled to make testing faster (as suggested for the exam)
function LoginForm(props) {
  const [email, setEmail] = useState('u1@p.it');
  const [password, setPassword] = useState('pwd');
  const [errorMessage, setErrorMessage] = useState('');

  const navigate = useNavigate();

  const doLogIn = (credentials) => {
    API.logIn(credentials)
      .then(user => {
        setErrorMessage('');
        props.loginSuccessful(user);
      })
      .catch(err => {
        //server returns err as string 'Wrong username or password'
        //during my tests I had missclicked and I closed terminal, 
        //causing network error and JS threw Error object (not a string)
        //for robustness I intercept other potential errors with generic message
        setErrorMessage(typeof err === 'string' ? err : 'Login failed. Try again!');
      });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setErrorMessage('');
    const credentials = { username: email, password: password };

    //client-side validation makes error appear after submission
    if (!email || !password) {
      setErrorMessage('Email or password cannot be empty');
    } else {
      doLogIn(credentials);
    }
  };

  return (
    <Container>
      <Row>
        <Col xs={3}></Col>
        <Col xs={6}>
          <h2 className="my-3">Login</h2>
          <Form onSubmit={handleSubmit}>
            {errorMessage
              ? <Alert variant="danger" dismissible onClose={() => setErrorMessage('')}>{errorMessage}</Alert>
              : null
            }
            <Form.Group controlId='email' className="mb-3">
              <Form.Label>Email</Form.Label>
              <Form.Control type="email" value={email}
                onChange={(event) => setEmail(event.target.value)} />
            </Form.Group>
            <Form.Group controlId='password' className="mb-3">
              <Form.Label>Password</Form.Label>
              <Form.Control type="password" value={password}
                onChange={(event) => setPassword(event.target.value)} />
            </Form.Group>
            <Button className="my-2" variant="primary" type="submit">Login</Button>
            <Button className="my-2 mx-2" variant="danger" onClick={() => navigate('/')}>Cancel</Button>
          </Form>
        </Col>
        <Col xs={3}></Col>
      </Row>
    </Container>
  );
}

// second-factor form: the admin enters the 6-digit TOTP code
// on success the session becomes "admin", on cancel the user continues
// as a normal user (the 2FA is optional, per the specification)
function TotpForm(props) {
  const [totpCode, setTotpCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const navigate = useNavigate();

  const doTotpVerify = () => {
    API.totpVerify(totpCode)
      .then(() => {
        setErrorMessage('');
        props.totpSuccessful();
        navigate('/');
      })
      .catch(() => {
        //generic error message
        setErrorMessage('Wrong code, please try again');
      });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setErrorMessage('');

    //the TOTP code is always 6 characters
    if (totpCode === '' || totpCode.length !== 6) {
      setErrorMessage('Invalid code: it must be 6 characters long');
    } else {
      doTotpVerify();
    }
  };

  return (
    <Container>
      <Row>
        <Col xs={3}></Col>
        <Col xs={6}>
          <h2 className="my-3">Two-Factor Authentication</h2>
          <h5>Please enter the code from your authenticator app</h5>
          <Form onSubmit={handleSubmit}>
            {errorMessage
              ? <Alert variant="danger" dismissible onClose={() => setErrorMessage('')}>{errorMessage}</Alert>
              : null
            }
            <Form.Group controlId='totpCode' className="mb-3">
              <Form.Label>Code</Form.Label>
              <Form.Control type="text" value={totpCode}
                onChange={(event) => setTotpCode(event.target.value)} />
            </Form.Group>
            <Button className="my-2" variant="primary" type="submit">Validate</Button>
            {/* the admin can skip the 2FA and keep using the app as a normal user */}
            <Button className="my-2 mx-2" variant="secondary" onClick={() => navigate('/')}>
              Continue without admin
            </Button>
            <Button className="my-2" variant="danger" onClick={() => props.cancelTotpLogin()}>
              Cancel
            </Button>
          </Form>
        </Col>
        <Col xs={3}></Col>
      </Row>
    </Container>
  );
}

export { LoginForm, TotpForm };

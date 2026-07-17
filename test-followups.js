const fetch = require('node-fetch'); // node 18+ has global fetch, we will use it

async function check() {
  try {
    const res = await fetch("http://localhost:5000/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "bdm1@eparivartan.com", password: "Password@123" })
    });
    const data = await res.json();
    const token = data.token;
    
    const fuRes = await fetch("http://localhost:5000/api/get-followups", {
      headers: { "Authorization": "Bearer " + token }
    });
    const fuData = await fuRes.json();
    console.log(JSON.stringify(fuData.slice(0, 5), null, 2));
  } catch (err) {
    console.error(err);
  }
}
check();

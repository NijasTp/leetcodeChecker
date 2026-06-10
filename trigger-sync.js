async function main() {
  console.log('Triggering POST /api/users/sync...');
  try {
    const res = await fetch('http://localhost:3000/api/users/sync', {
      method: 'POST'
    });
    console.log('Status:', res.status);
    const data = await res.json();
    console.log('Response:', JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Fetch error:', err);
  }
}
main();

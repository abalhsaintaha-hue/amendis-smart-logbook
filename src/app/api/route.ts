export async function GET() {
  return Response.json({
    name: 'Amendis Smart Logbook API',
    version: '1.0.0',
    status: 'ok',
  })
}

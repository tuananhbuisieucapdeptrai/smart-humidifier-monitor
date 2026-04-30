
const clients = []  // array of response objects, one per open browser tab

function addClient(res) {
  clients.push(res)
}

function removeClient(res) {
  const index = clients.indexOf(res)
  if (index !== -1) clients.splice(index, 1)
}

function pushToAll(data) {
  clients.forEach(res => {
    res.write(`data: ${JSON.stringify(data)}\n\n`)
  })
}

export { addClient, removeClient, pushToAll }
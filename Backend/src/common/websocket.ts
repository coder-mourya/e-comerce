import type { WebSocket } from 'ws';

export interface ActiveConnection {
  ws: WebSocket;
  user: any;
}

const activeConnections = new Set<ActiveConnection>();

export function addConnection(ws: WebSocket, user: any) {
  const conn: ActiveConnection = { ws, user };
  activeConnections.add(conn);
  return conn;
}

export function removeConnection(ws: WebSocket) {
  for (const conn of activeConnections) {
    if (conn.ws === ws) {
      activeConnections.delete(conn);
      break;
    }
  }
}

export function broadcast(event: string, payload: any) {
  const msg = JSON.stringify({ event, payload });

  for (const conn of activeConnections) {
    if (conn.ws.readyState !== 1) { // 1 = OPEN
      continue;
    }

    const { user } = conn;

    // Authorization checks:
    if (user.userType === 'ADMIN') {
      // Admins receive all updates
      conn.ws.send(msg);
    } else if (user.userType === 'DISTRIBUTOR') {
      // Distributors only receive updates for their own orders
      if (payload.distributorId && user.distributorId === payload.distributorId) {
        conn.ws.send(msg);
      }
    } else if (user.userType === 'EMPLOYEE') {
      // Employees must have view permission to receive updates
      // We will check userPermissions/role permissions
      const hasPermission = user.permissions?.includes('measurements.view') ||
        user.permissions?.includes('measurements.full_access');
      if (hasPermission) {
        conn.ws.send(msg);
      }
    }
  }
}

export function getActiveConnectionsCount() {
  return activeConnections.size;
}

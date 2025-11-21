<?php
/**
 * Simple MySQLi wrapper that provides a minimal PDO-like API used by the
 * application (prepare, bindParam, execute, fetch, fetchAll, rowCount,
 * lastInsertId, getAttribute). This lets us avoid using PDO while keeping
 * most existing code unchanged.
 *
 * Note: This is intentionally lightweight and aimed for development convenience.
 */

class DBStatement {
    private $conn;
    private $query;
    private $convertedQuery;
    private $bindings = [];
    private $stmt;
    private $result;

    public function __construct($conn, $query) {
        $this->conn = $conn; // mysqli instance
        $this->query = $query;
        $this->convertedQuery = $query;
    }

    // Store binding values. Accepts named (":name") or positional (1-based int)
    public function bindParam($param, $value) {
        $this->bindings[$param] = $value;
    }

    // Execute the prepared statement using mysqli. Returns boolean success.
    // Accept optional params array like PDOStatement::execute($params)
    public function execute($params = null) {
        if (is_array($params)) {
            // If associative (string keys) keep names with or without colon
            $isAssoc = array_keys($params) !== range(0, count($params) - 1);
            if ($isAssoc) {
                foreach ($params as $k => $v) {
                    $this->bindings[$k] = $v;
                }
            } else {
                // numeric array -> positional 1-based
                $i = 1;
                foreach ($params as $v) {
                    $this->bindings[$i++] = $v;
                }
            }
        }

        $query = $this->query;
        $query = $this->query;

        // Find named params like :name and convert to ? while preserving order
        $named = [];
        if (preg_match_all('/:([a-zA-Z0-9_]+)/', $query, $matches)) {
            foreach ($matches[1] as $name) {
                $named[] = $name;
            }
            // Replace named params with ?
            $query = preg_replace('/:[a-zA-Z0-9_]+/', '?', $query);
        }

        // Count ? placeholders
        $placeholders = substr_count($query, '?');

        // Build ordered params array
        $values = [];
        if (!empty($named)) {
            foreach ($named as $n) {
                if (array_key_exists(":$n", $this->bindings)) {
                    $values[] = $this->bindings[":$n"];
                } elseif (array_key_exists($n, $this->bindings)) {
                    $values[] = $this->bindings[$n];
                } else {
                    $values[] = null;
                }
            }
        } else {
            // positional bindings: look for numeric keys 1..N
            for ($i = 1; $i <= $placeholders; $i++) {
                if (array_key_exists($i, $this->bindings)) {
                    $values[] = $this->bindings[$i];
                } else {
                    $values[] = null;
                }
            }
        }

        $this->convertedQuery = $query;

        $this->stmt = $this->conn->prepare($query);
        if ($this->stmt === false) {
            error_log('DB prepare failed: ' . $this->conn->error . ' -- Query: ' . $query);
            return false;
        }

        if (count($values) > 0) {
            // Determine types: i for int, d for double, s for string
            $types = '';
            $params = [];
            foreach ($values as $v) {
                if (is_int($v)) $types .= 'i';
                elseif (is_float($v)) $types .= 'd';
                else $types .= 's';
                $params[] = $v;
            }

            // bind_param requires references
            $bind_names[] = $types;
            for ($i=0; $i<count($params); $i++) {
                $bind_name = 'param' . $i;
                $$bind_name = $params[$i];
                $bind_names[] = &$$bind_name;
            }
            call_user_func_array([$this->stmt, 'bind_param'], $bind_names);
        }

        $ok = $this->stmt->execute();
        if (!$ok) {
            error_log('DB execute failed: ' . $this->stmt->error . ' -- Query: ' . $this->convertedQuery);
            return false;
        }

        // Try to get a result set (requires mysqlnd). If unavailable, $this->result will be null.
        $res = $this->stmt->get_result();
        $this->result = $res;

        return true;
    }

    // Fetch single row as assoc
    public function fetch($fetch_style = null) {
        if ($this->result) {
            return $this->result->fetch_assoc();
        }
        return null;
    }

    // Fetch all rows
    public function fetchAll($fetch_style = null) {
        if ($this->result) {
            return $this->result->fetch_all(MYSQLI_ASSOC);
        }
        return [];
    }

    // Emulate rowCount()
    public function rowCount() {
        if ($this->result) {
            return $this->result->num_rows;
        }
        if ($this->stmt) {
            return $this->stmt->affected_rows;
        }
        return 0;
    }
}

class Database {
    private $host = 'localhost';
    private $db_name = 'badyetmate_db';
    private $username = 'badyet_user';
    private $password = 'badyet_pass';
    private $conn;

    public function getConnection() {
        if ($this->conn) return $this->conn;

        $mysqli = new mysqli($this->host, $this->username, $this->password, $this->db_name);
        if ($mysqli->connect_errno) {
            error_log('MySQL connect error: ' . $mysqli->connect_error);
            throw new Exception('Database connection failed: ' . $mysqli->connect_error);
        }

        // Use UTF8
        $mysqli->set_charset('utf8mb4');

        // Wrap mysqli in a connection wrapper that provides prepare() returning DBStatement
        $this->conn = new DBConnection($mysqli);
        return $this->conn;
    }

    // Backwards-compat helper: create a DBStatement that mimics PDOStatement
    public static function prepareStatement($conn, $query) {
        return new DBStatement($conn, $query);
    }
}

/**
 * Connection wrapper exposing a prepare method that returns DBStatement and
 * convenience helpers used by existing code.
 */
class DBConnection {
    private $mysqli;

    public function __construct($mysqli) {
        $this->mysqli = $mysqli;
    }

    public function prepare($query) {
        return new DBStatement($this->mysqli, $query);
    }

    public function query($q) {
        return $this->mysqli->query($q);
    }

    // Emulate PDO::lastInsertId()
    public function lastInsertId() {
        return $this->mysqli->insert_id;
    }

    // Provide access to mysqli properties when needed
    public function __get($name) {
        if ($name === 'insert_id') return $this->mysqli->insert_id;
        if ($name === 'server_info') return $this->mysqli->server_info;
        return null;
    }

    // Provide a getAttribute method similar to PDO for ATTR_SERVER_VERSION
    public function getAttribute($attr) {
        // PDO::ATTR_SERVER_VERSION numeric constant may not be defined here; accept string or int
        return $this->mysqli->server_info;
    }
}

// Helper function used across the app. Returns a mysqli connection.
function getDBConnection() {
    $database = new Database();
    return $database->getConnection();
}

// Provide small compatibility layer functions to keep existing code working
// If other parts of the app expect $db->prepare(...), we can call Database::prepareStatement
// directly where needed. Some files call $this->conn->lastInsertId(); replace uses
// of that with $db->insert_id in code or we can provide a helper here.
?>
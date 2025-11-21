<?php
class Transaction {
    private $conn;
    private $table_name = "transactions";

    public $id;
    public $user_id;
    public $category_id;
    public $amount;
    public $type;
    public $description;
    public $date;
    public $created_at;
    public $updated_at;

    public function __construct($db) {
        $this->conn = $db;
    }

    // Create transaction
    public function create() {
        $query = "INSERT INTO " . $this->table_name . " 
                  SET user_id=:user_id, category_id=:category_id, amount=:amount, 
                      type=:type, description=:description, date=:date, 
                      created_at=NOW(), updated_at=NOW()";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":user_id", $this->user_id);
        $stmt->bindParam(":category_id", $this->category_id);
        $stmt->bindParam(":amount", $this->amount);
        $stmt->bindParam(":type", $this->type);
        $stmt->bindParam(":description", $this->description);
        $stmt->bindParam(":date", $this->date);

        if($stmt->execute()) {
            $this->id = $this->conn->lastInsertId();
            return true;
        }

        return false;
    }

    // Get transactions by user
    public function getByUser($user_id, $limit = null, $offset = null) {
        $limitClause = $limit ? "LIMIT $limit" : "";
        $offsetClause = $offset ? "OFFSET $offset" : "";
        
        $query = "SELECT t.*, c.name as category_name, c.icon, c.color 
                  FROM " . $this->table_name . " t
                  LEFT JOIN categories c ON t.category_id = c.id
                  WHERE t.user_id = ?
                  ORDER BY t.date DESC, t.created_at DESC
                  $limitClause $offsetClause";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $user_id);
        $stmt->execute();

    return $stmt->fetchAll();
    }

    // Get transactions by date range
    public function getByDateRange($user_id, $start_date, $end_date) {
        $query = "SELECT t.*, c.name as category_name, c.icon, c.color 
                  FROM " . $this->table_name . " t
                  LEFT JOIN categories c ON t.category_id = c.id
                  WHERE t.user_id = ? AND t.date BETWEEN ? AND ?
                  ORDER BY t.date DESC, t.created_at DESC";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $user_id);
        $stmt->bindParam(2, $start_date);
        $stmt->bindParam(3, $end_date);
        $stmt->execute();

    return $stmt->fetchAll();
    }

    // Update transaction
    public function update() {
        $query = "UPDATE " . $this->table_name . " 
                  SET category_id=:category_id, amount=:amount, type=:type, 
                      description=:description, date=:date, updated_at=NOW() 
                  WHERE id=:id AND user_id=:user_id";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":category_id", $this->category_id);
        $stmt->bindParam(":amount", $this->amount);
        $stmt->bindParam(":type", $this->type);
        $stmt->bindParam(":description", $this->description);
        $stmt->bindParam(":date", $this->date);
        $stmt->bindParam(":id", $this->id);
        $stmt->bindParam(":user_id", $this->user_id);

        return $stmt->execute();
    }

    // Delete transaction
    public function delete() {
        $query = "DELETE FROM " . $this->table_name . " WHERE id=:id AND user_id=:user_id";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":id", $this->id);
        $stmt->bindParam(":user_id", $this->user_id);

        return $stmt->execute();
    }

    // Get spending summary
    public function getSpendingSummary($user_id, $start_date, $end_date) {
        $query = "SELECT 
                    c.name as category_name,
                    c.color,
                    SUM(t.amount) as total_amount,
                    COUNT(t.id) as transaction_count
                  FROM " . $this->table_name . " t
                  LEFT JOIN categories c ON t.category_id = c.id
                  WHERE t.user_id = ? AND t.type = 'expense' 
                    AND t.date BETWEEN ? AND ?
                  GROUP BY t.category_id, c.name, c.color
                  ORDER BY total_amount DESC";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $user_id);
        $stmt->bindParam(2, $start_date);
        $stmt->bindParam(3, $end_date);
        $stmt->execute();

    return $stmt->fetchAll();
    }
}
?>
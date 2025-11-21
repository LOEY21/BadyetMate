<?php
class Budget {
    private $conn;
    private $table_name = "budgets";

    public $id;
    public $user_id;
    public $category_id;
    public $amount;
    public $period;
    public $created_at;
    public $updated_at;

    public function __construct($db) {
        $this->conn = $db;
    }

    // Create budget
    public function create() {
        $query = "INSERT INTO " . $this->table_name . " 
                  SET user_id=:user_id, category_id=:category_id, amount=:amount, 
                      period=:period, created_at=NOW(), updated_at=NOW()";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":user_id", $this->user_id);
        $stmt->bindParam(":category_id", $this->category_id);
        $stmt->bindParam(":amount", $this->amount);
        $stmt->bindParam(":period", $this->period);

        if($stmt->execute()) {
            $this->id = $this->conn->lastInsertId();
            return true;
        }

        return false;
    }

    // Get budgets by user
    public function getByUser($user_id) {
        $query = "SELECT b.*, c.name as category_name, c.icon, c.color 
                  FROM " . $this->table_name . " b
                  LEFT JOIN categories c ON b.category_id = c.id
                  WHERE b.user_id = ?
                  ORDER BY b.created_at DESC";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $user_id);
        $stmt->execute();

    return $stmt->fetchAll();
    }

    // Update budget
    public function update() {
        $query = "UPDATE " . $this->table_name . " 
                  SET amount=:amount, period=:period, updated_at=NOW() 
                  WHERE id=:id AND user_id=:user_id";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":amount", $this->amount);
        $stmt->bindParam(":period", $this->period);
        $stmt->bindParam(":id", $this->id);
        $stmt->bindParam(":user_id", $this->user_id);

        return $stmt->execute();
    }

    // Delete budget
    public function delete() {
        $query = "DELETE FROM " . $this->table_name . " WHERE id=:id AND user_id=:user_id";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":id", $this->id);
        $stmt->bindParam(":user_id", $this->user_id);

        return $stmt->execute();
    }
}
?>
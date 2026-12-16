import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Inventory extends Model {
   declare id: number
   declare name: string
   declare updated_by: number
}


Inventory.init( {
    id: {
      autoIncrement: true,
      autoIncrementIdentity: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: "inventory_name_key"
    },
    updated_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'user',
        key: 'id'
      }
    }
  }, {
    sequelize: database,
    tableName: 'inventory',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "inventory_name_key",
        unique: true,
        fields: [
          { name: "name" },
        ]
      },
      {
        name: "inventory_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  }
);

export default Inventory;

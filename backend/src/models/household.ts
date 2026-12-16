
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Household extends Model {
   declare id: number
   declare name: string
   declare description: string | null
   declare owner_id: number
   declare inventory_id: number
   declare state: string | null // null: bundesweit
}


Household.init( {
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
      unique: "household_name_key"
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true
    },
    owner_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'user',
        key: 'id'
      }
    },
    inventory_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'inventory',
        key: 'id'
      }
    },
    state: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    sequelize: database,
    tableName: 'household',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "household_name_key",
        unique: true,
        fields: [
          { name: "name" },
        ]
      },
      {
        name: "household_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  }
);

export default Household;
 

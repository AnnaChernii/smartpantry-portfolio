
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Shopping_list extends Model {
   declare id: number
   declare name: string
   declare description: string | null
   declare user_id: number
   declare inventory_id: number | null
   declare total: number | null
}

Shopping_list.init( {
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
      unique: "shopping_list_name_key"
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'user',
        key: 'id'
      }
    },
    inventory_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "can be null",
      references: {
        model: 'inventory',
        key: 'id'
      }
    },
    total: {
      type: DataTypes.DECIMAL,
      allowNull: true,
      comment: "Sum of all bought items"
    }
  }, {
    sequelize: database,
    tableName: 'shopping_list',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "shopping_list_name_key",
        unique: true,
        fields: [
          { name: "name" },
        ]
      },
      {
        name: "shopping_list_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  }
);

export default Shopping_list;


import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Shopping_List_Product extends Model {
   declare shopping_list_id: number
   declare product_id: number
   declare bought: boolean
   declare amount: number
}

// Milch (3 l) [0]

Shopping_List_Product.init( {
    shopping_list_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'shopping_list',
        key: 'id'
      }
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'product',
        key: 'id'
      }
    },
    bought: {
      type: DataTypes.BOOLEAN,
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL,
      allowNull: false
    }
  }, {
    sequelize: database,
    tableName: 'shopping_list_product',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "shopping_list_product_pkey",
        unique: true,
        fields: [
          { name: "shopping_list_id" },
          { name: "product_id" },
        ]
      },
    ]
  }
);

export default Shopping_List_Product;
 


import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Product_Additive extends Model {
   declare product_id: number
   declare additive_id: number
}


Product_Additive.init( {
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'product',
        key: 'id'
      }
    },
    additive_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'additive',
        key: 'id'
      }
    }
  }, {
    sequelize: database,
    tableName: 'product_additive',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "product_additive_pkey",
        unique: true,
        fields: [
          { name: "product_id" },
          { name: "additive_id" },
        ]
      },
    ]
  }
);

export default Product_Additive;
 

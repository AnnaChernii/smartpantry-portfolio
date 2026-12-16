
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Warning extends Model {
   declare id: number
   declare product_id: number
   declare title: string
   declare link: string // URL zu lebensmittelwarnung.de
   declare best_before: string | null // Einzelnes Datum (yyyy-mm-dd) oder Hinweistext.
   declare packaging: string | null
   declare text: string
   declare states: string[] // leer: bundesweit
   declare updatedAt: Date
}


Warning.init( {
    id: {
      autoIncrement: true,
      autoIncrementIdentity: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'product',
        key: 'id'
      }
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    link: {
      type: DataTypes.STRING,
      allowNull: false
    },
    best_before: {
      type: DataTypes.STRING,
      allowNull: true
    },
    packaging: {
      type: DataTypes.STRING,
      allowNull: true
    },
    text: {
      type: DataTypes.STRING,
      allowNull: false
    },
    states: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      comment: "Bundesländer, leer: alle"
    }
  }, {
    sequelize: database,
    tableName: 'warning',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "warning_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  }
);

export default Warning;
 

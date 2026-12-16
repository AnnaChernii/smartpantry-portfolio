
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Additive extends Model {
   declare id: number
   declare name: string
   declare e_number: string
   declare allergy: string
   declare carcinogenic: string
}


Additive.init( {
    id: {
      autoIncrement: true,
      autoIncrementIdentity: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    e_number: {
      type: DataTypes.CHAR(4),
      allowNull: true,
      comment: "E and three digits"
    },
    allergy: {
      type: DataTypes.STRING,
      allowNull: true
    },
    carcinogenic: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    sequelize: database,
    tableName: 'additive',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "additive_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  }
);

export default Additive;
 


import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Discounter extends Model {
   declare id: number
   declare name: string
   declare address: string
   declare URL: string
}


Discounter.init( {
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
        unique: true,
    },
    address: {
      type: DataTypes.STRING,
      allowNull: false
    },
    URL: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    sequelize: database,
    tableName: 'discounter',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "discounter_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  }
);

export default Discounter;
 

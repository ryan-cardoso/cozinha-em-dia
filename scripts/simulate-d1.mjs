import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

export function simulationDatabase(){
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../drizzle/0000_launch.sql',import.meta.url),'utf8'));
  const database={
    sqlite,
    prepare(query){
      return {
        bind(...params){return statement(query,params);},
        ...statement(query,[])
      };
    },
    async batch(operations){
      sqlite.exec('BEGIN IMMEDIATE');
      try{
        const result=[];
        for(const operation of operations)result.push(await operation.run());
        sqlite.exec('COMMIT');
        return result;
      }catch(error){sqlite.exec('ROLLBACK');throw error;}
    }
  };
  function statement(query,params){
    return {
      async first(){return sqlite.prepare(query).get(...params)??null;},
      async all(){return {results:sqlite.prepare(query).all(...params)};},
      async run(){return {meta:{changes:Number(sqlite.prepare(query).run(...params).changes)}};}
    };
  }
  return database;
}

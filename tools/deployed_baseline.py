#!/usr/bin/env python3
"""Resolve last actual successful GitHub Pages deploy from trusted Actions jobs.
A successful workflow alone is insufficient; its deploy step must have succeeded.
Run only in the repository Actions context with actions:read. Fail closed.
"""
import json,os,urllib.parse,urllib.request,re
from datetime import datetime

def select_deploy(runs,jobs):
    successful=[]
    for run in runs:
        if run.get('head_branch')!='main' or run.get('status')!='completed':continue
        for job in jobs(run):
            if job.get('name') != 'deploy':continue
            for step in job.get('steps',[]):
                if step.get('name')=='Deploy to GitHub Pages' and step.get('conclusion')=='success' and step.get('completed_at'):
                    sha=run.get('head_sha','')
                    if not re.fullmatch(r'[0-9a-f]{40}',sha):raise ValueError('invalid workflow head SHA')
                    successful.append((datetime.fromisoformat(step['completed_at'].replace('Z','+00:00')),sha,run['id'],job.get('_attempt',run.get('run_attempt',1))))
    if not successful:raise ValueError('no actual successful Pages deployment step found')
    t,sha,id_,attempt=max(successful)
    return {'deployed_sha':sha,'run_id':id_,'run_attempt':attempt,'completed_at':t.isoformat()}

def resolve():
    token=os.environ.get('GH_TOKEN');repo=os.environ.get('GITHUB_REPOSITORY');api=os.environ.get('GITHUB_API_URL','https://api.github.com')
    if not token or not repo or not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',repo):raise ValueError('trusted Actions context missing')
    def get(path):
        req=urllib.request.Request(api+'/repos/'+repo+path,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'})
        with urllib.request.urlopen(req,timeout=20) as r:return json.load(r)
    runs=[];page=1;job_cache={}
    def jobs(run):
        id_=run['id']
        if id_==int(os.environ.get('GITHUB_RUN_ID','0')):return []
        if id_ not in job_cache:
            all_jobs=[]
            for attempt in range(1,run.get('run_attempt',1)+1):
                data=get('/actions/runs/'+str(id_)+'/attempts/'+str(attempt)+'/jobs?per_page=100')
                if data.get('total_count',0)>100:raise ValueError('job evidence truncated')
                for job in data['jobs']:all_jobs.append(dict(job,_attempt=attempt))
            job_cache[id_]=all_jobs
        return job_cache[id_]
    while page<=10:
        data=get('/actions/workflows/deploy-pages.yml/runs?branch=main&status=completed&per_page=30&page='+str(page));r=data['workflow_runs'];runs.extend(r)
        try:return select_deploy(runs,jobs)
        except ValueError as e:
            if str(e)!='no actual successful Pages deployment step found':raise
            if len(r)<30:raise
        page+=1
    raise ValueError('no authoritative successful deployment in bounded scan')

def select_worker_deploy(runs,jobs):
    successful=[]
    for run in runs:
        if run.get('head_branch')!='main':continue
        for job in jobs(run):
            if job.get('name')!='verify-and-deploy':continue
            for step in job.get('steps',[]):
                if step.get('name')=='Deploy hardened Worker' and step.get('conclusion')=='success' and step.get('completed_at'):
                    commit=run.get('head_sha','')
                    if not re.fullmatch(r'[0-9a-f]{40}',commit):raise ValueError('invalid Worker deployment head SHA')
                    successful.append((datetime.fromisoformat(step['completed_at'].replace('Z','+00:00')),commit,run['id'],job.get('_attempt',run.get('run_attempt',1))))
    if not successful:raise ValueError('no actual successful Worker deployment step found')
    t,commit,id_,attempt=max(successful)
    return {'deployed_sha':commit,'run_id':id_,'run_attempt':attempt,'completed_at':t.isoformat()}

def resolve_worker():
    token=os.environ.get('GH_TOKEN');repo=os.environ.get('GITHUB_REPOSITORY');api=os.environ.get('GITHUB_API_URL','https://api.github.com')
    if not token or not repo or not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',repo):raise ValueError('trusted Actions context missing')
    def get(path):
        req=urllib.request.Request(api+'/repos/'+repo+path,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'})
        with urllib.request.urlopen(req,timeout=20) as r:return json.load(r)
    runs=[];page=1
    # Include prior attempts: a later failed or skipped rerun cannot erase a
    # successful deployed version, and an older rerun may be the latest deploy.
    while page<=20:
        data=get('/actions/workflows/deploy-worker.yml/runs?branch=main&per_page=100&page='+str(page))
        r=data['workflow_runs'];runs.extend(r)
        if len(r)<100:break
        page+=1
    else:raise ValueError('Worker deployment census truncated')
    # GitHub updated_at bounds its completed step times. Scan runs newest
    # updated first; stop only once all remaining runs predate verified deploy.
    runs.sort(key=lambda r:(r.get('status')!='completed',r.get('updated_at','')),reverse=True)
    successful=[]
    for run in runs:
        latest=select_worker_deploy(successful,lambda x:x['_jobs']) if successful else None
        if latest and run.get('status')=='completed' and run.get('updated_at') and datetime.fromisoformat(run['updated_at'].replace('Z','+00:00')) < datetime.fromisoformat(latest['completed_at']):break
        all_jobs=[]
        for attempt in range(1,run.get('run_attempt',1)+1):
            data=get('/actions/runs/'+str(run['id'])+'/attempts/'+str(attempt)+'/jobs?per_page=100')
            if data.get('total_count',0)>100:raise ValueError('Worker job evidence truncated')
            all_jobs.extend(dict(job,_attempt=attempt) for job in data['jobs'])
        candidate=dict(run,_jobs=all_jobs)
        try:select_worker_deploy([candidate],lambda x:x['_jobs'])
        except ValueError as e:
            if str(e)!='no actual successful Worker deployment step found':raise
        else:successful.append(candidate)
    return select_worker_deploy(successful,lambda x:x['_jobs'])

if __name__=='__main__':print(json.dumps(resolve(),sort_keys=True))
